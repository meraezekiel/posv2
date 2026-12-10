import { useCallback, useState } from 'react';

import { plural } from '@/domain/catalog';
import { MONTHS, dayKey, keyLabel } from '@/domain/sales';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type Props = {
  today: string;
  from: string;
  to: string;
  onApply: (from: string, to: string) => void;
};

function monthOf(key: string): { y: number; m: number } {
  const [y, m] = key.split('-').map(Number);
  return { y, m: m - 1 };
}

/** Whole days from `a` to `b` inclusive, both YYYY-MM-DD. */
function spanDays(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000) + 1;
}

/** A month calendar: tap the first day, then the last. Days after today can't be picked. */
export function useDateRangeSheetHandler({ today, from, to, onApply }: Props) {
  const [start, setStart] = useState<string | null>(from);
  const [end, setEnd] = useState<string | null>(to);
  const [cursor, setCursor] = useState(() => monthOf(to || today));

  const pick = useCallback(
    (key: string) => {
      // A third tap, or a tap before the first day, starts a new range.
      if (!start || end || key < start) {
        setStart(key);
        setEnd(null);
      } else {
        setEnd(key);
      }
    },
    [end, start],
  );

  const firstWeekday = new Date(cursor.y, cursor.m, 1).getDay();
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const last = end ?? start;
  const cells = Array.from({ length: firstWeekday + daysInMonth }, (_, i) => {
    if (i < firstWeekday) return { key: `blank-${i}`, label: '', blank: true as const };
    const day = i - firstWeekday + 1;
    const key = dayKey(new Date(cursor.y, cursor.m, day).getTime());
    const future = key > today;
    return {
      key,
      label: String(day),
      blank: false as const,
      future,
      today: key === today,
      edge: key === start || key === end,
      inside: !!start && !!last && key > start && key < last,
      press: () => !future && pick(key),
    };
  });

  const canNext = dayKey(new Date(cursor.y, cursor.m + 1, 1).getTime()) <= today;
  const rangeEnd = end ?? start;

  return {
    title: `${MONTHS[cursor.m]} ${cursor.y}`,
    weekdays: WEEKDAYS,
    cells,
    prevMonth: useCallback(
      () => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 })),
      [],
    ),
    nextMonth: useCallback(() => {
      if (!canNext) return;
      setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }));
    }, [canNext]),
    canNext,
    summary: !start
      ? 'Tap the first day'
      : !end
        ? `${keyLabel(start, today)} · tap the last day, or apply for one day`
        : `${keyLabel(start, today)} – ${keyLabel(end, today)} · ${plural(spanDays(start, end), 'day')}`,
    canApply: !!start,
    apply: useCallback(() => {
      if (start && rangeEnd) onApply(start, rangeEnd);
    }, [onApply, rangeEnd, start]),
  };
}
