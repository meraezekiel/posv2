import { money } from './catalog';
import { clockLabel, daysAgo } from './sales';

/**
 * Cash the owner takes out of the drawer — for supplies, personal use, a bank
 * deposit. Every one is recorded and never deleted: a mistake is voided, which
 * keeps the entry on the list with who voided it and when.
 */
export const CASH_OUT_REASONS = ['Supplies', 'Owner withdrawal', 'Bank deposit', 'Other'] as const;
export type CashOutReason = (typeof CASH_OUT_REASONS)[number];

/**
 * One step in a cash out's life. The list only ever grows: an edit adds a step
 * holding the new values and the first step keeps the original input, so the
 * owner is as accountable as anyone else.
 */
export type CashOutEvent = {
  type: 'recorded' | 'edited' | 'voided';
  /** Epoch ms. */
  at: number;
  by: string;
  /** The values as they stood after this step. */
  amount: number;
  reason: CashOutReason;
  note?: string;
  /** Why an edit was made. */
  why?: string;
};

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
  /** Every step, oldest first. Entries saved before this existed have none; see cashOutEvents. */
  events?: CashOutEvent[];
};

/** The full trail for an entry, rebuilding it for older records that never kept one. */
export function cashOutEvents(c: CashOut): CashOutEvent[] {
  if (c.events?.length) return c.events;
  const base: CashOutEvent = { type: 'recorded', at: c.at, by: c.by, amount: c.amount, reason: c.reason, ...(c.note ? { note: c.note } : {}) };
  return c.voidedAt
    ? [base, { type: 'voided', at: c.voidedAt, by: c.voidedBy ?? 'owner', amount: c.amount, reason: c.reason, ...(c.note ? { note: c.note } : {}) }]
    : [base];
}

/** What was typed the first time, before any edit. */
export function cashOutOriginal(c: CashOut): CashOutEvent {
  return cashOutEvents(c)[0];
}

export const wasEdited = (c: CashOut) => cashOutEvents(c).some((e) => e.type === 'edited');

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

const peso = (n: number) => money(n);

/** How one entry reads on screen: the current values, whether it was edited, and the full trail. */
export function describeCashOut(c: CashOut) {
  const events = cashOutEvents(c);
  const first = events[0];
  const edited = events.some((e) => e.type === 'edited');
  const label = { recorded: 'Recorded', edited: 'Edited', voided: 'Voided' } as const;
  return {
    id: c.id,
    amount: `−${peso(c.amount)}`,
    title: c.reason,
    meta: `${clockLabel(c.at)} · by ${c.by}${c.note ? ` · ${c.note}` : ''}`,
    voided: !!c.voidedAt,
    voidedNote: c.voidedAt ? `Voided ${clockLabel(c.voidedAt)} by ${c.voidedBy ?? 'owner'}` : '',
    edited,
    /** What was typed first, shown whenever the entry was changed. */
    originalNote: edited
      ? `Originally ${peso(first.amount)} · ${first.reason}${first.note ? ` · ${first.note}` : ''}`
      : '',
    trail: events.map((e) => {
      const detail = e.type === 'voided' ? '' : ` · ${peso(e.amount)} · ${e.reason}${e.note ? ` · ${e.note}` : ''}`;
      return `${label[e.type]} ${clockLabel(e.at)} by ${e.by}${detail}${e.why ? ` · Why: ${e.why}` : ''}`;
    }),
  };
}
