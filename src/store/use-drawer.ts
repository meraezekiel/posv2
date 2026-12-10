import { useMemo } from 'react';

import { cashOutTotal, todaysCashOutLog, todaysCashOuts } from '@/domain/cashout';
import { drawerCash } from '@/domain/drawer';
import { daysAgo } from '@/domain/sales';

import { usePosStore } from './pos-store';

/**
 * Today's drawer, worked out live from the sales, utang payments and cash outs.
 * Shared by End of Day and the Cash out button, so both always agree.
 */
export function useDrawer() {
  const { sales, saleAmount, today, utangPayments, todayClose, cashOuts, eodStart } = usePosStore();

  // Today's completed sales, from their own timestamps; `today` rolls over at midnight.
  const todaysSales = useMemo(
    () => sales.filter((s) => s.status === 'Completed' && daysAgo(s.at, today) === 0),
    [sales, today],
  );

  /** Utang paid back today is cash in the drawer too. */
  const utangToday = useMemo(
    () =>
      utangPayments
        .filter((p) => daysAgo(p.at, today) === 0 && (!todayClose || p.at <= todayClose.closedAt))
        .reduce((n, p) => n + p.amount, 0),
    [today, todayClose, utangPayments],
  );

  const cashToday = useMemo(
    () => drawerCash(todaysSales, saleAmount) + utangToday,
    [saleAmount, todaysSales, utangToday],
  );

  /** Cash the owner took out today; voided entries stay on the list but stop counting. */
  const outToday = useMemo(() => cashOutTotal(todaysCashOuts(cashOuts, today)), [cashOuts, today]);
  const outLog = useMemo(() => todaysCashOutLog(cashOuts, today), [cashOuts, today]);

  return {
    todaysSales,
    utangToday,
    cashToday,
    outToday,
    outLog,
    /** What the app expects in the drawer right now. */
    expectedNow: (Number(eodStart) || 0) + cashToday - outToday,
  };
}
