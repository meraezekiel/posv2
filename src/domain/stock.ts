import type { Product } from './catalog';
import { SaleRecord, keptQty } from './sales';

/**
 * Stock that moved without a sale: a delivery, a count correction, or items
 * coming back from a void or refund. Sales themselves are read from history.
 */
export type StockMoveKind = 'in' | 'adjust' | 'void' | 'refund';

export type StockMove = {
  id: string;
  pid: string;
  /** Units added (+) or taken off (−) the shelf. */
  delta: number;
  kind: StockMoveKind;
  at: number;
  by: string;
  /** Adjustment reason, e.g. Damaged. */
  reason?: string;
  /** Unit cost entered on a stock-in. */
  cost?: number;
  /** The sale a void or refund belongs to. */
  saleNo?: string;
};

/** One line of a product's stock history, newest first. `at` is null for the starting count. */
export type HistoryEntry = {
  key: string;
  delta: number;
  label: string;
  at: number | null;
};

const KIND_LABEL: Record<StockMoveKind, string> = {
  in: 'Stock in',
  adjust: 'Adjusted',
  void: 'Voided back',
  refund: 'Refunded back',
};

/**
 * Everything that changed a product's count: each sale, stock-in, adjustment,
 * void and refund. Whatever the history doesn't explain is shown as the
 * starting count, so the lines always add up to what's on hand.
 */
export function productHistory(product: Product, sales: SaleRecord[], moves: StockMove[]): HistoryEntry[] {
  const entries: HistoryEntry[] = [];
  const mine = moves.filter((m) => m.pid === product.id);

  mine.forEach((m) => {
    const detail =
      m.kind === 'in'
        ? m.cost != null && m.cost > 0
          ? ` · cost ₱${m.cost.toFixed(2)}`
          : ''
        : m.kind === 'adjust'
          ? m.reason
            ? ` · ${m.reason.toLowerCase()}`
            : ''
          : m.saleNo
            ? ` · ${m.saleNo}`
            : '';
    entries.push({ key: m.id, delta: m.delta, label: `${KIND_LABEL[m.kind]}${detail}`, at: m.at });
  });

  sales.forEach((sale) => {
    sale.items.forEach((item, i) => {
      if (item.pid !== product.id) return;
      entries.push({ key: `${sale.no}-${i}`, delta: -item.qty, label: `Sold · ${sale.no}`, at: sale.at });

      // Sales from before returns were recorded: show what came back at the sale's own time.
      const recorded = (kind: StockMoveKind) =>
        mine.filter((m) => m.kind === kind && m.saleNo === sale.no).reduce((n, m) => n + m.delta, 0);
      const refundGap = (item.refunded ?? 0) - recorded('refund');
      if (refundGap > 0) {
        entries.push({ key: `${sale.no}-${i}-r`, delta: refundGap, label: `Refunded back · ${sale.no}`, at: sale.at });
      }
      if (sale.status === 'Voided' && recorded('void') === 0 && keptQty(item) > 0) {
        entries.push({ key: `${sale.no}-${i}-v`, delta: keptQty(item), label: `Voided back · ${sale.no}`, at: sale.at });
      }
    });
  });

  entries.sort((a, b) => (b.at ?? 0) - (a.at ?? 0));

  const explained = entries.reduce((n, e) => n + e.delta, 0);
  const opening = product.stock - explained;
  if (opening !== 0) entries.push({ key: 'opening', delta: opening, label: 'Starting count', at: null });
  return entries;
}
