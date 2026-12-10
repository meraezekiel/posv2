import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { cashOutTotal } from '@/domain/cashout';
import { money } from '@/domain/catalog';
import { clockLabel, dayKey, keyLabel } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

/** Every cash out ever recorded, newest day first, voided ones included and marked. */
export function useCashOutHistoryHandler() {
  const router = useRouter();
  const { cashOuts, today } = usePosStore();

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
      entries: list.map((c) => ({
        id: c.id,
        amount: `−${money(c.amount)}`,
        title: c.reason,
        meta: `${clockLabel(c.at)} · by ${c.by}${c.note ? ` · ${c.note}` : ''}`,
        voided: !!c.voidedAt,
        voidedNote: c.voidedAt ? `Voided ${clockLabel(c.voidedAt)} by ${c.voidedBy ?? 'owner'}` : '',
      })),
    }));
  }, [cashOuts, today]);

  const grand = useMemo(() => cashOutTotal(cashOuts.filter((c) => !c.voidedAt)), [cashOuts]);

  return {
    back: useCallback(() => router.back(), [router]),
    days,
    empty: cashOuts.length === 0,
    summary: `${money(grand)} taken out in total`,
  };
}
