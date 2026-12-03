/**
 * Sales history. Every sale carries the moment it was rung up (`at`, epoch ms);
 * "Today", "Yesterday" and the report ranges are worked out from it when shown,
 * so a sale moves from Today to Yesterday on its own at midnight.
 */
export type SaleStatus = 'Completed' | 'Voided' | 'Refunded';

export type SaleItem = {
  pid: string;
  qty: number;
  /** Price and name are snapshotted for sales rung up in the app. */
  price?: number;
  name?: string;
  /** How many of `qty` have been refunded. A line can be refunded in parts, never past `qty`. */
  refunded?: number;
};

/** Units of a line still sold — what a refund hasn't taken back. */
export function keptQty(item: SaleItem): number {
  return Math.max(0, item.qty - (item.refunded ?? 0));
}

export type SaleRecord = {
  no: string;
  /** When the sale was rung up, in epoch milliseconds. */
  at: number;
  method: string;
  cashier: string;
  status: SaleStatus;
  reason?: string;
  /** Cash half of a split payment — the drawer count needs it. */
  cashPart?: number;
  /** Cash handed over and change given, for a cash sale's receipt. */
  tendered?: number;
  change?: number;
  /** GCash reference number the cashier typed, if any. */
  refNo?: string;
  /** The customer an Utang sale is charged to. */
  customerId?: string;
  customerName?: string;
  items: SaleItem[];
};

/** A sale as saved by builds before `at` existed: a day offset and a clock label. */
type LegacySaleRecord = Omit<SaleRecord, 'at'> & { at?: number; dayIdx?: number; time?: string };

export type Role = 'owner' | 'cashier';

export const PIN_MAX_TRIES = 5;
export const PIN_LOCK_MS = 30000;

export const VOID_REASONS = ['Wrong item', 'Changed mind', 'Cashier error', 'Test sale'];
export const ADJUST_REASONS = ['Damaged', 'Expired', 'Lost', 'Count correction'];
export const REFUND_REASONS = ['Expired', 'Damaged', 'Wrong item', 'Other'];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Local midnight at the start of the day that `ms` falls in. */
export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Local calendar day as YYYY-MM-DD — the key a closed day is saved under. */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Local midnight of a YYYY-MM-DD key. */
function startOfKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

/**
 * Whole calendar days between `at` and the day `today` (a YYYY-MM-DD key from
 * the store): 0 = today, 1 = yesterday. Taking the day as an argument keeps
 * render code pure, and re-renders it when the store's day rolls over.
 */
export function daysAgo(at: number, today: string): number {
  // Rounded, so a daylight-saving day of 23 or 25 hours still counts as one.
  return Math.max(0, Math.round((startOfKey(today) - startOfDay(at)) / DAY_MS));
}

const DAY_LABELS: Record<number, string> = { 0: 'Today', 1: 'Yesterday' };

export function dayLabel(dayIdx: number): string {
  return DAY_LABELS[dayIdx] || `${dayIdx} days ago`;
}

/** 3:12 PM — formatted by hand because Hermes ignores toLocaleString options. */
export function clockLabel(ms: number): string {
  const d = new Date(ms);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Dec 3, 2026 — by hand, for the same Hermes reason as clockLabel. */
export function dateLabel(ms: number): string {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

/** Dec 3 (or Dec 3, 2025 when it isn't this year) for a YYYY-MM-DD key. */
export function keyLabel(key: string, today: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}${String(y) === today.slice(0, 4) ? '' : `, ${y}`}`;
}

/** Local midnight of a YYYY-MM-DD key, exported for the date range picker. */
export function keyToMs(key: string): number {
  return startOfKey(key);
}

/** Minutes after midnight for a "3:12 PM" label; noon if it can't be read. */
function minutesFromLabel(label: string | undefined): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((label ?? '').trim());
  if (!match) return 12 * 60;
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return hour * 60 + Number(match[2]);
}

/**
 * Gives an old saved sale a real timestamp. Those sales only knew "N days ago"
 * as of whenever they were saved, so this pins them to that many days before
 * `now` — the closest guess there is — and from then on they age normally.
 */
export function withTimestamp(sale: LegacySaleRecord, now: number = Date.now()): SaleRecord {
  const { dayIdx, time, ...rest } = sale;
  if (typeof sale.at === 'number') return { ...rest, at: sale.at };
  const at = startOfDay(now) - (dayIdx ?? 0) * DAY_MS + minutesFromLabel(time) * 60 * 1000;
  return { ...rest, at: Math.min(at, now) };
}

/** Optional sample history for a demo, loaded on request from Backup and restore. */
const SAMPLE_SALES: LegacySaleRecord[] = [
  { no: '#1041', dayIdx: 0, time: '3:12 PM', method: 'Cash', cashier: 'Ana', status: 'Completed', items: [{ pid: 'p2', qty: 3 }, { pid: 'p8', qty: 2 }] },
  { no: '#1040', dayIdx: 0, time: '2:48 PM', method: 'GCash', refNo: '0093 2211 4456', cashier: 'Ana', status: 'Completed', items: [{ pid: 'p4', qty: 1 }, { pid: 'p7', qty: 1 }] },
  { no: '#1039', dayIdx: 0, time: '1:30 PM', method: 'Cash', cashier: 'Owner', status: 'Voided', reason: 'Voided · cashier error', items: [{ pid: 'p1', qty: 2 }] },
  { no: '#1038', dayIdx: 0, time: '11:05 AM', method: 'Utang', customerId: 'c1', customerName: 'Aling Rosa', cashier: 'Owner', status: 'Completed', items: [{ pid: 'p6', qty: 4 }, { pid: 'p3', qty: 6 }] },
  { no: '#1037', dayIdx: 1, time: '6:40 PM', method: 'Cash', cashier: 'Ana', status: 'Completed', items: [{ pid: 'p1', qty: 4 }, { pid: 'p5', qty: 2 }] },
  { no: '#1036', dayIdx: 1, time: '4:15 PM', method: 'Cash', cashier: 'Ana', status: 'Refunded', reason: 'Refunded · expired stock', items: [{ pid: 'p2', qty: 2, refunded: 2 }] },
  { no: '#1033', dayIdx: 2, time: '10:30 AM', method: 'Split', cashPart: 50, cashier: 'Ana', status: 'Completed', items: [{ pid: 'p4', qty: 2 }, { pid: 'p1', qty: 1 }] },
  { no: '#1031', dayIdx: 3, time: '7:15 PM', method: 'Utang', customerId: 'c2', customerName: 'Mang Jun', cashier: 'Ana', status: 'Completed', items: [{ pid: 'p2', qty: 5 }, { pid: 'p8', qty: 2 }] },
  { no: '#1035', dayIdx: 1, time: '9:22 AM', method: 'GCash', cashier: 'Owner', status: 'Completed', items: [{ pid: 'p4', qty: 2 }, { pid: 'p8', qty: 5 }] },
  { no: '#1029', dayIdx: 4, time: '5:02 PM', method: 'Cash', cashier: 'Ana', status: 'Completed', items: [{ pid: 'p7', qty: 3 }, { pid: 'p3', qty: 8 }] },
  { no: '#1014', dayIdx: 18, time: '12:44 PM', method: 'Cash', cashier: 'Owner', status: 'Completed', items: [{ pid: 'p5', qty: 6 }, { pid: 'p1', qty: 3 }] },
];

export function sampleSales(now: number = Date.now()): SaleRecord[] {
  return SAMPLE_SALES.map((s) => withTimestamp({ ...s, items: s.items.map((i) => ({ ...i })) }, now));
}
