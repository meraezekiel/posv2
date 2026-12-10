import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { money, plural } from '@/domain/catalog';
import { clockLabel, dayLabel, daysAgo } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

const FILTERS = [
  { key: 'All', label: 'All' },
  { key: 'Cash', label: 'Cash' },
  { key: 'GCash', label: 'GCash' },
  { key: 'Utang', label: 'Utang' },
];

export function useSalesHistoryHandler() {
  const router = useRouter();
  const { sales, saleAmount, itemPrice, held, today } = usePosStore();
  const [filter, setFilter] = useState('All');

  // Newest first, each with its day worked out from the sale's own timestamp.
  // `today` is a dependency so the grouping rolls over at midnight.
  const dated = useMemo(
    () =>
      sales
        .map((sale) => ({ sale, day: daysAgo(sale.at, today) }))
        .sort((a, b) => b.sale.at - a.sale.at),
    [sales, today],
  );

  const filtered = useMemo(
    () => dated.filter(({ sale }) => filter === 'All' || sale.method === filter),
    [dated, filter],
  );

  const rows = useMemo(
    () =>
      filtered.map(({ sale, day }, i) => {
        const newDay = i === 0 || filtered[i - 1].day !== day;
        return {
          no: sale.no,
          time: clockLabel(sale.at),
          status: sale.status,
          meta: `${plural(sale.items.reduce((n, x) => n + x.qty, 0), 'item')} · ${sale.method} · ${sale.cashier}`,
          // A fully refunded sale is worth 0 now, so show what it was (struck through).
          total: money(
            sale.status === 'Refunded'
              ? sale.items.reduce((n, x) => n + itemPrice(x) * x.qty, 0)
              : saleAmount(sale),
          ),
          dayHeader: newDay ? dayLabel(day) : null,
          dayTotal: newDay
            ? money(
                dated
                  .filter((x) => x.day === day && x.sale.status === 'Completed')
                  .reduce((n, x) => n + saleAmount(x.sale), 0),
              )
            : '',
        };
      }),
    [dated, filtered, itemPrice, saleAmount],
  );

  const summary = useMemo(() => {
    const todays = dated.filter((x) => x.day === 0 && x.sale.status === 'Completed');
    return `${todays.length} today · ${money(todays.reduce((n, x) => n + saleAmount(x.sale), 0))}`;
  }, [dated, saleAmount]);

  return {
    summary,
    filters: FILTERS,
    filter,
    setFilter,
    rows,
    heldLine: held.length ? `${held.length} parked` : 'none parked',
    openHeld: () => router.push('/sales/held'),
  };
}
