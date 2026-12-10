import type { DayClose } from './settings';

/**
 * When the counted cash doesn't match what the app expects, closing the day
 * needs a reason. It is saved with the day, so a pattern of shortages shows.
 */
export const VARIANCE_REASONS = [
  'Change error',
  'Cash out not recorded',
  'Unrecorded sale',
  'Customer shortchanged',
  'Unknown',
  'Other',
] as const;
export type VarianceReason = (typeof VARIANCE_REASONS)[number];

const cents = (n: number) => Math.round(n * 100) / 100;

/** Counted minus expected: negative is short, positive is over. */
export function varianceOf(counted: number, expected: number): number {
  return cents(counted - expected);
}

export const isBalanced = (variance: number) => Math.abs(variance) < 0.005;

/** A saved day's difference; older records didn't store it, so it is worked out. */
export function savedVariance(close: DayClose): number {
  return close.variance ?? varianceOf(close.counted, close.expected);
}

export type VarianceKind = 'balanced' | 'short' | 'over';

export function varianceKind(variance: number): VarianceKind {
  return isBalanced(variance) ? 'balanced' : variance < 0 ? 'short' : 'over';
}

export type HistorySummary = {
  days: number;
  withDifference: number;
  /** Sum of the shortages only, as a positive number. */
  totalShort: number;
  /** Sum of the overages only. */
  totalOver: number;
};

export function summarizeDays(closes: DayClose[]): HistorySummary {
  let withDifference = 0;
  let totalShort = 0;
  let totalOver = 0;
  for (const c of closes) {
    const v = savedVariance(c);
    if (isBalanced(v)) continue;
    withDifference += 1;
    if (v < 0) totalShort += -v;
    else totalOver += v;
  }
  return { days: closes.length, withDifference, totalShort: cents(totalShort), totalOver: cents(totalOver) };
}
