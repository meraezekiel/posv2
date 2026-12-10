import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { CashOutReason, cashOutTotal, todaysCashOutLog, todaysCashOuts } from '@/domain/cashout';
import { money } from '@/domain/catalog';
import { VARIANCE_REASONS, VarianceReason } from '@/domain/dayclose';
import { SaleRecord, clockLabel, daysAgo, keyLabel, keyToMs } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { useUiStore } from '@/store/ui-store';
import { color } from '@/theme/tokens';

import type { PinPurpose } from '../../PinSheet/implementation/PinSheet';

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
    eodCarried,
    eodActual,
    setEodStart,
    setEodActual,
    todayClose,
    closeDay,
    utangPayments,
    cashOuts,
    recordCashOut,
    voidCashOut,
    showGlobalToast,
  } = usePosStore();
  const { askConfirm } = useUiStore();

  const [pinPurpose, setPinPurpose] = useState<PinPurpose>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [reason, setReason] = useState<VarianceReason | null>(null);
  const [varianceNote, setVarianceNote] = useState('');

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

  /** Cash the owner took out today; voided entries stay on the list but stop counting. */
  const outToday = useMemo(() => cashOutTotal(todaysCashOuts(cashOuts, today)), [cashOuts, today]);
  const outLog = useMemo(() => todaysCashOutLog(cashOuts, today), [cashOuts, today]);

  /** Sales rung up after the day was closed — on today's list, but not in its count. */
  const afterClose = useMemo(
    () => (todayClose ? todaysSales.filter((s) => s.at > todayClose.closedAt) : []),
    [todayClose, todaysSales],
  );

  // Once closed, the screen shows what was saved, not a live recount.
  const startValue = todayClose ? String(todayClose.start) : eodStart;
  const cashSales = todayClose ? todayClose.cashSales : cashToday;
  const cashOutShown = todayClose ? (todayClose.cashOut ?? 0) : outToday;
  const expected = todayClose ? todayClose.expected : (Number(eodStart) || 0) + cashToday - outToday;
  const actualValue = todayClose ? String(todayClose.counted) : eodActual;
  const counted = !!actualValue;
  const difference = (Number(actualValue) || 0) - expected;
  const balanced = Math.abs(difference) < 0.005;

  // A count that doesn't match can't be closed without saying why.
  const needsReason = counted && !closed && !balanced;
  // Shown while the starting cash is still the amount left over from the last closed day.
  const carriedNote =
    !closed && eodCarried && Number(eodStart) === eodCarried.amount
      ? `Carried over from ${daysAgo(keyToMs(eodCarried.day), today) === 1 ? 'yesterday' : keyLabel(eodCarried.day, today)}: ${money(eodCarried.amount)} was left in the drawer. Change it if that’s not what’s there now.`
      : '';

  const canClose = counted && !closed && isOwner && (!needsReason || !!reason);

  const close = useCallback(() => {
    if (!canClose) return;
    closeDay({
      start: Number(eodStart) || 0,
      cashSales: cashToday,
      expected,
      counted: Number(eodActual) || 0,
      cashOut: outToday,
      variance: Math.round(difference * 100) / 100,
      ...(needsReason && reason ? { varianceReason: reason } : {}),
      ...(needsReason && varianceNote.trim() ? { varianceNote: varianceNote.trim() } : {}),
    });
    showGlobalToast('Day closed · tomorrow starts a fresh count');
    router.back();
  }, [
    canClose,
    cashToday,
    closeDay,
    difference,
    eodActual,
    eodStart,
    expected,
    needsReason,
    outToday,
    reason,
    router,
    showGlobalToast,
    varianceNote,
  ]);

  const askCashOut = useCallback(() => {
    if (closed) {
      showGlobalToast('Today is closed — nothing more can be taken out');
      return;
    }
    if (!isOwner) {
      showGlobalToast('Cashiers can’t do this — ask the owner');
      return;
    }
    setPinPurpose('cashout');
  }, [closed, isOwner, showGlobalToast]);

  const onPinSuccess = useCallback(() => {
    setPinPurpose(null);
    setSheetOpen(true);
  }, []);

  const saveCashOut = useCallback(
    (amount: number, reason: CashOutReason, note: string) => {
      recordCashOut(amount, reason, note);
      setSheetOpen(false);
      showGlobalToast(`Cash out recorded · ${money(amount)} · ${reason}`);
    },
    [recordCashOut, showGlobalToast],
  );

  const askVoid = useCallback(
    (id: string) => {
      if (closed || !isOwner) return;
      askConfirm({
        title: 'Void this cash out?',
        body: 'It stays on the list, marked voided, and the expected cash goes back up.',
        label: 'Void it',
        action: () => {
          voidCashOut(id);
          showGlobalToast('Cash out voided');
        },
      });
    },
    [askConfirm, closed, isOwner, showGlobalToast, voidCashOut],
  );

  const cashOutRows = outLog.map((c) => ({
    id: c.id,
    amount: `−${money(c.amount)}`,
    title: c.reason,
    meta: `${clockLabel(c.at)} · by ${c.by}${c.note ? ` · ${c.note}` : ''}`,
    voided: !!c.voidedAt,
    voidedNote: c.voidedAt ? `Voided ${clockLabel(c.voidedAt)} by ${c.voidedBy ?? 'owner'}` : '',
    canVoid: !c.voidedAt && !closed && isOwner,
  }));

  const afterCloseCash = drawerCash(afterClose, saleAmount);

  return {
    back: useCallback(() => router.back(), [router]),
    closed,
    start: startValue,
    carriedNote,
    setStart: setEodStart,
    cashSales: money(cashSales),
    cashLabel:
      !todayClose && utangToday > 0
        ? `Cash sales + ${money(utangToday)} utang paid`
        : 'Cash sales today',
    cashOutValue: cashOutShown > 0 ? `−${money(cashOutShown)}` : '',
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
        : !counted
          ? 'Enter the counted cash'
          : needsReason && !reason
            ? 'Pick a reason for the difference'
            : 'Close the day',
    close,

    needsReason,
    reasons: VARIANCE_REASONS,
    reason,
    setReason,
    varianceNote,
    setVarianceNote,
    // What was saved when the day closed with a difference.
    savedReason: todayClose?.varianceReason ?? '',
    savedNote: todayClose?.varianceNote ?? '',
    openHistory: useCallback(() => router.push('/reports/days'), [router]),

    cashOutRows,
    askCashOut,
    askVoid,
    pinPurpose,
    cancelPin: useCallback(() => setPinPurpose(null), []),
    onPinSuccess,
    sheetOpen,
    closeSheet: useCallback(() => setSheetOpen(false), []),
    saveCashOut,
    available: expected,
  };
}
