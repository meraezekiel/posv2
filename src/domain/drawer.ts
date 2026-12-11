import type { SaleRecord } from './sales';

/**
 * Cash that went into the drawer: cash sales in full, plus the cash half of a
 * split. Refunds hand cash back, so the split's cash half never exceeds what's left.
 */
export function drawerCash(sales: SaleRecord[], saleAmount: (sale: SaleRecord) => number): number {
  return sales.reduce(
    (n, s) =>
      n +
      (s.method === 'Cash'
        ? saleAmount(s)
        : s.method === 'Split'
          ? Math.min(s.cashPart ?? 0, saleAmount(s))
          : 0),
    0,
  );
}
