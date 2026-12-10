import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { cashOutTotal, describeCashOut } from '@/domain/cashout';
import { money } from '@/domain/catalog';
import { dayKey, keyLabel } from '@/domain/sales';
import { cashOutSyncNote } from '@/cloud/cash-out-note';
import { useCloudSync } from '@/cloud/cloud-sync';
import { usePosStore } from '@/store/pos-store';

import { useCashOutActions } from '../../CashOutFlow/implementation/useCashOutActions';

/**
 * Every cash out ever recorded, newest day first. Anyone signed in can read it,
 * cashiers included, with the full audit trail. Only the owner can change today's.
 */
export function useCashOutHistoryHandler() {
  const router = useRouter();
  const { cashOuts, today } = usePosStore();
  const actions = useCashOutActions();
  const cloud = useCloudSync();
  const [open, setOpen] = useState<string[]>([]);

  const days = useMemo(() => {
    const byDay = new Map<string, typeof cashOuts>();
    for (const c of [...cashOuts].sort((a, b) => b.at - a.at)) {
      const key = dayKey(c.at);
      byDay.set(key, [...(byDay.get(key) ?? []), c]);
    }
    return [...byDay.entries()].map(([day, list]) => ({
      day,
      title: keyLabel(day, today),
      // Voided entries stay on the list but don't count toward the day's total.
      total: money(cashOutTotal(list.filter((c) => !c.voidedAt))),
      entries: list.map((c) => ({ ...describeCashOut(c), canAct: actions.canAct(c), entry: c, trailOpen: open.includes(c.id) })),
    }));
  }, [actions, cashOuts, open, today]);

  const grand = useMemo(() => cashOutTotal(cashOuts.filter((c) => !c.voidedAt)), [cashOuts]);

  return {
    back: useCallback(() => router.back(), [router]),
    days,
    empty: cashOuts.length === 0,
    summary: `${money(grand)} taken out in total`,
    syncNote: cashOutSyncNote(cloud.cashOutsBehind, cloud.cashOutIssue),
    toggleTrail: useCallback((id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : o.concat([id]))), []),
    edit: actions.edit,
    askVoid: actions.askVoid,
    flow: actions.flow,
    closeFlow: actions.close,
  };
}
