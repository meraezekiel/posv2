import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { money } from '@/domain/catalog';
import { SaleRecord, clockLabel, daysAgo } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { color } from '@/theme/tokens';

/**
 * Cash that went into the drawer: cash sales in full, plus the cash half of a
 * split. Refunds hand cash back, so the split's cash half never exceeds what's left.
 */
function drawerCash(sales: SaleRecord[], saleAmount: (sale: SaleRecord) => number): number {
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

export function useEndOfDayHandler() {
  const router = useRouter();
  const {
    sales,
    saleAmount,
    today,
    role,
    eodStart,
    eodActual,
    setEodStart,
    setEodActual,
    todayClose,
    closeDay,
    utangPayments,
    showGlobalToast,
  } = usePosStore();

  const isOwner = role === 'owner';
  const closed = !!todayClose;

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

  /** Sales rung up after the day was closed — on today's list, but not in its count. */
  const afterClose = useMemo(
    () => (todayClose ? todaysSales.filter((s) => s.at > todayClose.closedAt) : []),
    [todayClose, todaysSales],
  );

  // Once closed, the screen shows what was saved, not a live recount.
  const startValue = todayClose ? String(todayClose.start) : eodStart;
  const cashSales = todayClose ? todayClose.cashSales : cashToday;
  const expected = todayClose ? todayClose.expected : (Number(eodStart) || 0) + cashToday;
  const actualValue = todayClose ? String(todayClose.counted) : eodActual;
  const counted = !!actualValue;
  const difference = (Number(actualValue) || 0) - expected;
  const balanced = Math.abs(difference) < 0.005;

  const canClose = counted && !closed && isOwner;

  const close = useCallback(() => {
    if (!canClose) return;
    closeDay({
      start: Number(eodStart) || 0,
      cashSales: cashToday,
      expected,
      counted: Number(eodActual) || 0,
    });
    showGlobalToast('Day closed · tomorrow starts a fresh count');
    router.back();
  }, [canClose, cashToday, closeDay, eodActual, eodStart, expected, router, showGlobalToast]);

  const afterCloseCash = drawerCash(afterClose, saleAmount);

  return {
    back: useCallback(() => router.back(), [router]),
    closed,
    start: startValue,
    setStart: setEodStart,
    cashSales: money(cashSales),
    cashLabel:
      !todayClose && utangToday > 0
        ? `Cash sales + ${money(utangToday)} utang paid`
        : 'Cash sales today',
    expected: money(expected),
    actual: actualValue,
    setActual: setEodActual,
    difference: counted ? `${difference >= 0 ? '+' : '−'}${money(Math.abs(difference))}` : '—',
    differenceColor: !counted ? color.textFaint : balanced ? color.accentSoft : color.accentPale,
    note: todayClose
      ? afterClose.length
        ? `${afterClose.length} ${afterClose.length === 1 ? 'sale' : 'sales'} rung up after closing (${money(afterCloseCash)} cash). They're in today's sales but not in this count.`
        : 'This count is saved. Tomorrow starts a fresh one.'
      : !counted
        ? "Count the drawer, then type what's really there."
        : balanced
          ? "Spot on — the drawer matches the day's cash sales."
          : difference > 0
            ? `Over by ${money(difference)}. Check for an unrecorded sale.`
            : `Short by ${money(-difference)}. Check change given and voids.`,
    canClose,
    closeLabel: todayClose
      ? `Closed at ${clockLabel(todayClose.closedAt)} by ${todayClose.closedBy}`
      : !isOwner
        ? 'Only the owner can close the day'
        : counted
          ? 'Close the day'
          : 'Enter the counted cash',
    close,
  };
}
