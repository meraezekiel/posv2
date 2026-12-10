import { useMemo } from 'react';

import { money } from '@/domain/catalog';
import { dayKey, keptQty } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

/**
 * Crunches the numbers behind Reports for the days `from`–`to` (YYYY-MM-DD,
 * both included): range total, the three stat tiles,
 * best sellers and the payment split. Profit only shows for the owner, and
 * only for the share of sales whose products carry a cost.
 */
export function useReportTotalsHandler(from: string, to: string) {
  const { sales, products, saleAmount, itemPrice, productName, role } = usePosStore();

  return useMemo(() => {
    // Partly refunded sales stay Completed and count for what was kept.
    const inRange = sales.filter((s) => {
      if (s.status !== 'Completed') return false;
      const key = dayKey(s.at);
      return key >= from && key <= to;
    });
    const total = inRange.reduce((n, s) => n + saleAmount(s), 0);

    let profit = 0;
    let costedRevenue = 0;
    inRange.forEach((sale) =>
      sale.items.forEach((item) => {
        const product = products.find((p) => p.id === item.pid);
        const price = itemPrice(item);
        if (product && product.cost != null) {
          profit += (price - product.cost) * keptQty(item);
          costedRevenue += price * keptQty(item);
        }
      }),
    );
    const costedPct = total ? Math.round((costedRevenue / total) * 100) : 0;

    const tally: Record<string, number> = {};
    inRange.forEach((sale) =>
      sale.items.forEach((item) => {
        const key = item.name || productName(item.pid);
        tally[key] = (tally[key] || 0) + itemPrice(item) * keptQty(item);
      }),
    );
    const ranked = Object.keys(tally)
      .map((name) => ({ name, amount: tally[name] }))
      .filter((r) => r.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
    const top = ranked.length ? ranked[0].amount : 1;

    const itemsSold = inRange.reduce(
      (n, s) => n + s.items.reduce((m, i) => m + keptQty(i), 0),
      0,
    );

    return {
      total,
      stats: [
        { value: String(inRange.length), label: inRange.length === 1 ? 'sale' : 'sales' },
        { value: money(inRange.length ? total / inRange.length : 0), label: 'average sale' },
        role !== 'owner'
          ? { value: String(itemsSold), label: 'items sold' }
          : costedRevenue > 0
            ? {
                value: money(profit),
                label: costedPct < 100 ? `profit · ${costedPct}% of sales costed` : 'profit',
              }
            : { value: '—', label: 'add costs to see profit' },
      ],
      bestSellers: ranked.map((r) => ({
        name: r.name,
        value: money(r.amount),
        pct: Math.round((r.amount / top) * 100),
      })),
      // Every method has a row, so the rows always add up to the total above.
      byMethod: ['Cash', 'GCash', 'Utang', 'Split'].map((method) => {
        const of = inRange.filter((s) => s.method === method);
        const amount = of.reduce((n, s) => n + saleAmount(s), 0);
        // A split's cash half is capped at what's left after a refund; the rest went by GCash.
        const cash = of.reduce((n, s) => n + Math.min(s.cashPart ?? 0, saleAmount(s)), 0);
        return {
          label: method,
          value: money(amount),
          detail: method === 'Split' && amount > 0 ? `${money(cash)} cash · ${money(amount - cash)} GCash` : null,
        };
      }),
    };
  }, [from, itemPrice, productName, products, role, saleAmount, sales, to]);
}
