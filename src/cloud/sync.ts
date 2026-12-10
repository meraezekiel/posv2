import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from './client';
import { CashOutRow, ProductRow, SaleRow, signature } from './rows';

/**
 * Mirrors the phone into the owner's online tables: what changed since the
 * last push is upserted, what was removed on the phone is deleted online.
 * The memo remembers what was last sent, per owner account, so a sync only
 * sends the difference.
 */
export type SyncMemo = {
  userId: string;
  products: Record<string, string>;
  sales: Record<string, string>;
  /** Absent in memos saved before cash outs were synced. */
  cashOuts?: Record<string, string>;
};

const MEMO_KEY = 'posv2:cloud-sync:v1';
const BATCH = 200;
const PAGE = 1000;

export async function loadMemo(): Promise<SyncMemo | null> {
  try {
    const raw = await AsyncStorage.getItem(MEMO_KEY);
    return raw ? (JSON.parse(raw) as SyncMemo) : null;
  } catch {
    return null;
  }
}

async function saveMemo(memo: SyncMemo): Promise<void> {
  await AsyncStorage.setItem(MEMO_KEY, JSON.stringify(memo)).catch(() => {});
}

export async function clearMemo(): Promise<void> {
  await AsyncStorage.removeItem(MEMO_KEY).catch(() => {});
}

function client() {
  if (!supabase) throw new Error('The web dashboard is not set up in this build.');
  return supabase;
}

/** What an account already holds online, so connecting never silently replaces it. */
export async function remoteSummary(): Promise<{ products: number; sales: number; storeName: string; syncedAt: string | null }> {
  const db = client();
  const [products, sales, store] = await Promise.all([
    db.from('products').select('id', { count: 'exact', head: true }),
    db.from('sales').select('no', { count: 'exact', head: true }),
    db.from('stores').select('name, synced_at').maybeSingle(),
  ]);
  const error = products.error ?? sales.error ?? store.error;
  if (error) throw error;
  return {
    products: products.count ?? 0,
    sales: sales.count ?? 0,
    storeName: store.data?.name ?? '',
    syncedAt: store.data?.synced_at ?? null,
  };
}

/** Every key an online table holds for this owner, a page at a time. */
async function remoteKeys(table: 'products' | 'sales', key: 'id' | 'no'): Promise<string[]> {
  const db = client();
  const keys: string[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db.from(table).select(key).range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as Record<string, string>[];
    rows.forEach((r) => keys.push(r[key]));
    if (rows.length < PAGE) return keys;
  }
}

async function mirror<Row extends object>(
  table: 'products' | 'sales',
  key: 'id' | 'no',
  userId: string,
  rows: Row[],
  keyOf: (row: Row) => string,
  sent: Record<string, string>,
  reconcile: boolean,
): Promise<Record<string, string>> {
  const db = client();
  const next: Record<string, string> = {};
  const changed: Row[] = [];
  rows.forEach((row) => {
    const sig = signature(row);
    next[keyOf(row)] = sig;
    if (sent[keyOf(row)] !== sig) changed.push(row);
  });

  for (let i = 0; i < changed.length; i += BATCH) {
    const batch = changed
      .slice(i, i + BATCH)
      .map((row) => ({ ...row, owner_id: userId, updated_at: new Date().toISOString() }));
    const { error } = await db.from(table).upsert(batch, { onConflict: `owner_id,${key}` });
    if (error) throw error;
  }

  // The first sync for an account checks what is really online; after that the memo is enough.
  const known = reconcile ? await remoteKeys(table, key) : Object.keys(sent);
  const gone = known.filter((k) => !(k in next));
  for (let i = 0; i < gone.length; i += BATCH) {
    const { error } = await db.from(table).delete().eq('owner_id', userId).in(key, gone.slice(i, i + BATCH));
    if (error) throw error;
  }
  return next;
}

/**
 * Cash outs only ever go up: new and changed entries are sent, and nothing is
 * deleted online, even if the phone is wiped, so the audit trail outlives the phone.
 * A table that isn't set up yet (or a refused edit of the trail) must not stop the
 * products and sales from syncing, so those two cases are skipped here.
 */
async function pushCashOuts(userId: string, rows: CashOutRow[], sent: Record<string, string>): Promise<Record<string, string>> {
  const db = client();
  const next: Record<string, string> = { ...sent };
  const changed = rows.filter((row) => sent[row.id] !== signature(row));
  for (let i = 0; i < changed.length; i += BATCH) {
    const slice = changed.slice(i, i + BATCH);
    const batch = slice.map((row) => ({ ...row, owner_id: userId, updated_at: new Date().toISOString() }));
    const { error } = await db.from('cash_outs').upsert(batch, { onConflict: 'owner_id,id' });
    if (error) {
      const text = `${error.code ?? ''} ${error.message}`;
      // Missing table (migration not run yet) or the audit-trail guard: leave them for a later try.
      if (/PGRST205|42P01|does not exist|schema cache|audit trail/i.test(text)) return next;
      throw error;
    }
    slice.forEach((row) => (next[row.id] = signature(row)));
  }
  return next;
}

export type SyncInput = {
  storeName: string;
  vatEnabled: boolean;
  products: ProductRow[];
  sales: SaleRow[];
  cashOuts: CashOutRow[];
};

/** One full sync. Returns the memo to keep; throws if any step failed (the next sync retries). */
export async function pushAll(userId: string, input: SyncInput, memo: SyncMemo | null): Promise<SyncMemo> {
  const db = client();
  const fresh = !memo || memo.userId !== userId;
  const sent = fresh ? { userId, products: {}, sales: {}, cashOuts: {} } : memo;

  const products = await mirror('products', 'id', userId, input.products, (r) => r.id, sent.products, fresh);
  const sales = await mirror('sales', 'no', userId, input.sales, (r) => r.no, sent.sales, fresh);

  const cashOuts = await pushCashOuts(userId, input.cashOuts, sent.cashOuts ?? {});

  const { error } = await db.from('stores').upsert(
    { owner_id: userId, name: input.storeName, vat_enabled: input.vatEnabled, synced_at: new Date().toISOString() },
    { onConflict: 'owner_id' },
  );
  if (error) throw error;

  const next = { userId, products, sales, cashOuts };
  await saveMemo(next);
  return next;
}

/** True for "no signal" style failures, which just wait for the next try. */
export function isOffline(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
  return /network request failed|failed to fetch|networkerror|load failed|timeout/i.test(message);
}
