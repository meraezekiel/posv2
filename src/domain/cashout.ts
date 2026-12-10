import { daysAgo } from './sales';

/**
 * Cash the owner takes out of the drawer — for supplies, personal use, a bank
 * deposit. Every one is recorded and never deleted: a mistake is voided, which
 * keeps the entry on the list with who voided it and when.
 */
export const CASH_OUT_REASONS = ['Supplies', 'Owner withdrawal', 'Bank deposit', 'Other'] as const;
export type CashOutReason = (typeof CASH_OUT_REASONS)[number];

export type CashOut = {
  id: string;
  /** Epoch ms. */
  at: number;
  /** Who took it out — always approved with the owner PIN. */
  by: string;
  amount: number;
  reason: CashOutReason;
  note?: string;
  voidedAt?: number;
  voidedBy?: string;
};

/** What is wrong with an amount typed for a cash out, or null when it is fine. */
export function cashOutProblem(amount: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return 'Enter how much is being taken out.';
  return null;
}

/** The cash outs that still stand for today (voided ones excluded). */
export function todaysCashOuts(list: CashOut[], today: string): CashOut[] {
  return list.filter((c) => !c.voidedAt && daysAgo(c.at, today) === 0);
}

/** Everything recorded today, voided or not, newest first — for the list on screen. */
export function todaysCashOutLog(list: CashOut[], today: string): CashOut[] {
  return list.filter((c) => daysAgo(c.at, today) === 0).sort((a, b) => b.at - a.at);
}

export function cashOutTotal(list: CashOut[]): number {
  return list.reduce((n, c) => n + c.amount, 0);
}
