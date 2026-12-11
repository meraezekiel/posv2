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

/** Why some cash outs have not reached the server, so the phone can say so instead of hiding it. */
export type CashOutIssue = 'missing-table' | 'refused' | null;

export type CashOutPush = {
  sent: Record<string, string>;
  issue: CashOutIssue;
  /** Entries still not confirmed online after this sync. */
  behind: number;
};

const MISSING_TABLE = /PGRST205|42P01|does not exist|schema cache/i;
const REFUSED = /audit trail|row-level security|violates/i;

/**
 * Cash outs only ever go up: new and changed entries are sent, and nothing is
 * deleted online, even if the phone is wiped, so the audit trail outlives the phone.
 * A table that isn't set up yet, or an entry the server refuses, must not stop the
 * products and sales from syncing, but it is never silent: the count of entries that
 * didn't make it is returned and shown to the owner and the cashiers.
 */
async function pushCashOuts(userId: string, rows: CashOutRow[], sent: Record<string, string>): Promise<CashOutPush> {
  const db = client();
  const next: Record<string, string> = { ...sent };
  let issue: CashOutIssue = null;
  const upsert = (batch: CashOutRow[]) =>
    db
      .from('cash_outs')
      .upsert(
        batch.map((row) => ({ ...row, owner_id: userId, updated_at: new Date().toISOString() })),
        { onConflict: 'owner_id,id' },
      );

  const changed = rows.filter((row) => sent[row.id] !== signature(row));
  for (let i = 0; i < changed.length; i += BATCH) {
    const slice = changed.slice(i, i + BATCH);
    const { error } = await upsert(slice);
    if (!error) {
      slice.forEach((row) => (next[row.id] = signature(row)));
      continue;
    }
    const text = `${error.code ?? ''} ${error.message}`;
    if (MISSING_TABLE.test(text)) {
      issue = 'missing-table';
      break;
    }
    if (!REFUSED.test(text)) throw error; // network and the like: the next sync retries
    // One bad entry must not hold back the good ones, so send them one by one.
    for (const row of slice) {
      const one = await upsert([row]);
      if (!one.error) next[row.id] = signature(row);
      else if (REFUSED.test(`${one.error.code ?? ''} ${one.error.message}`)) issue = 'refused';
      else throw one.error;
    }
  }
  const behind = rows.filter((row) => next[row.id] !== signature(row)).length;
  return { sent: next, issue: behind ? (issue ?? 'refused') : null, behind };
}

export type SyncInput = {
  storeName: string;
  vatEnabled: boolean;
  products: ProductRow[];
  sales: SaleRow[];
  cashOuts: CashOutRow[];
};

export type SyncResult = { memo: SyncMemo; cashOutIssue: CashOutIssue; cashOutsBehind: number };

/** How many of these cash outs differ from what was last confirmed online. */
export function cashOutsNotSent(rows: CashOutRow[], sent: Record<string, string> | null | undefined): number {
  return rows.filter((row) => sent?.[row.id] !== signature(row)).length;
}

const MISSING_COLUMN = /cash_outs_on_phone|cash_out_ids_on_phone|PGRST204|schema cache/i;

/**
 * One full sync. Throws if a step failed (the next sync retries); otherwise says
 * what to keep and how cash outs fared. Cash outs go first, and `onCashOuts`
 * hears how they fared straight away, so a products or sales problem can't hold
 * them back or hide how many are still on the phone only.
 */
export async function pushAll(
  userId: string,
  input: SyncInput,
  memo: SyncMemo | null,
  onCashOuts?: (pushed: CashOutPush) => void,
): Promise<SyncResult> {
  const db = client();
  const fresh = !memo || memo.userId !== userId;
  const sent = fresh ? { userId, products: {}, sales: {}, cashOuts: {} } : memo;

  const pushed = await pushCashOuts(userId, input.cashOuts, sent.cashOuts ?? {});
  onCashOuts?.(pushed);

  const products = await mirror('products', 'id', userId, input.products, (r) => r.id, sent.products, fresh);
  const sales = await mirror('sales', 'no', userId, input.sales, (r) => r.no, sent.sales, fresh);

  const store = { owner_id: userId, name: input.storeName, vat_enabled: input.vatEnabled, synced_at: new Date().toISOString() };
  // Which cash outs the phone holds, so the dashboard can check each one arrived.
  // Older databases lack these columns; then the store row is sent without them.
  const tries = [
    { ...store, cash_outs_on_phone: input.cashOuts.length, cash_out_ids_on_phone: input.cashOuts.map((c) => c.id) },
    { ...store, cash_outs_on_phone: input.cashOuts.length },
    store,
  ];
  let error: { code?: string; message: string } | null = null;
  for (const row of tries) {
    ({ error } = await db.from('stores').upsert(row, { onConflict: 'owner_id' }));
    if (!error || !MISSING_COLUMN.test(`${error.code ?? ''} ${error.message}`)) break;
  }
  if (error) throw error;

  const next = { userId, products, sales, cashOuts: pushed.sent };
  await saveMemo(next);
  return { memo: next, cashOutIssue: pushed.issue, cashOutsBehind: pushed.behind };
}

/** True for "no signal" style failures, which just wait for the next try. */
export function isOffline(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
  return /network request failed|failed to fetch|networkerror|load failed|timeout/i.test(message);
}
