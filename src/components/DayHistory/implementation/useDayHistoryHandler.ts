import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { money } from '@/domain/catalog';
import { savedVariance, summarizeDays, varianceKind } from '@/domain/dayclose';
import { clockLabel, keyLabel } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { useColors } from '@/theme/theme';

export function useDayHistoryHandler() {
  const color = useColors();
  const router = useRouter();
  const { closedDays, today } = usePosStore();

  const rows = useMemo(
    () =>
      [...closedDays]
        .sort((a, b) => (a.day < b.day ? 1 : -1))
        .map((c) => {
          const variance = savedVariance(c);
          const kind = varianceKind(variance);
          return {
            day: c.day,
            title: keyLabel(c.day, today),
            kind,
            badge:
              kind === 'balanced'
                ? 'Balanced'
                : kind === 'short'
                  ? `Short ${money(-variance)}`
                  : `Over ${money(variance)}`,
            badgeColor: kind === 'balanced' ? color.accentSoft : color.accentPale,
            counts: `Expected ${money(c.expected)} · Counted ${money(c.counted)}`,
            cashOut: c.cashOut && c.cashOut > 0 ? `Cash out ${money(c.cashOut)}` : '',
            reason: c.varianceReason ?? '',
            note: c.varianceNote ?? '',
            closedBy: `Closed ${clockLabel(c.closedAt)} by ${c.closedBy}`,
          };
        }),
    [closedDays, color, today],
  );

  const sum = useMemo(() => summarizeDays(closedDays), [closedDays]);

  return {
    back: useCallback(() => router.back(), [router]),
    rows,
    empty: rows.length === 0,
    summary: {
      days: `${sum.days} ${sum.days === 1 ? 'day' : 'days'} closed`,
      differences:
        sum.withDifference === 0
          ? 'Every count matched'
          : `${sum.withDifference} with a difference`,
      short: money(sum.totalShort),
      over: money(sum.totalOver),
    },
  };
}
