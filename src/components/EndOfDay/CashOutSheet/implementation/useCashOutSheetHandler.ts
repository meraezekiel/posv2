import { useCallback, useRef, useState } from 'react';

import { CASH_OUT_REASONS, CashOutReason, cashOutProblem } from '@/domain/cashout';
import { money } from '@/domain/catalog';

/** Even when the drawer could cover it, this much is flagged for a second look. */
const LARGE_AMOUNT = 10000;

type Args = {
  /** What the app expects to be in the drawer right now. */
  available: number;
  /** Editing: start from the existing values and ask why they are being changed. */
  initial?: { amount: number; reason: CashOutReason; note?: string };
  onSave: (amount: number, reason: CashOutReason, note: string, why: string) => void;
};

/** Mounted only while open, so every cash out starts from a clean form. */
export function useCashOutSheetHandler({ available, initial, onSave }: Args) {
  const editing = !!initial;
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [reason, setReason] = useState<CashOutReason>(initial?.reason ?? 'Supplies');
  const [note, setNote] = useState(initial?.note ?? '');
  const [why, setWhy] = useState('');
  // Two steps: fill it in, then read the amount back before it is saved.
  const [checking, setChecking] = useState(false);
  const saved = useRef(false);

  // Whole centavos only, so a typed 12.345 can't leave a fraction in the totals.
  const value = Math.round(Number(amount) * 100) / 100;
  const problem = amount ? cashOutProblem(value) : null;
  // An edit has to change something and say why, so the trail explains itself.
  const unchanged =
    !!initial && value === initial.amount && reason === initial.reason && note.trim() === (initial.note ?? '');
  const canSave = !!amount && !cashOutProblem(value) && (!editing || (!unchanged && !!why.trim()));

  // Allowed, because the real drawer can hold more than the app knows about, but flagged.
  const overNote =
    canSave && value > available + 0.005
      ? `That is more than the ${money(Math.max(0, available))} the app expects in the drawer. Check the amount.`
      : null;
  // The read-back step says which check tripped: a big amount, more than the drawer, or both.
  const large = canSave && value >= LARGE_AMOUNT;
  const over = !!overNote;
  const checkWarning =
    large || over
      ? `${
          large && over
            ? `This is a large amount, and more than the ${money(Math.max(0, available))} the app expects in the drawer.`
            : large
              ? 'This is a large amount.'
              : `This is more than the ${money(Math.max(0, available))} the app expects in the drawer.`
        } Check it twice before saving: cashiers and the dashboard will see it.`
      : null;

  const review = useCallback(() => {
    if (canSave) setChecking(true);
  }, [canSave]);

  const confirm = useCallback(() => {
    // A second tap while the sheet is closing must not record it twice.
    if (!canSave || saved.current) return;
    saved.current = true;
    onSave(value, reason, note, why);
  }, [canSave, note, onSave, reason, value, why]);

  return {
    amount,
    setAmount,
    editing,
    why,
    setWhy,
    unchanged,
    reason,
    setReason,
    reasons: CASH_OUT_REASONS,
    note,
    setNote,
    problem,
    overNote,
    canSave,
    review,
    checking,
    back: useCallback(() => setChecking(false), []),
    confirm,
    checkWarning,
    /** What the second step asks, in words: the amount read back, and for an edit the change. */
    question: initial
      ? `Change ${money(initial.amount)} to ${money(value)}?`
      : `Take out ${money(value)}?`,
    summary: `${reason}${note.trim() ? ` · ${note.trim()}` : ''}`,
    confirmLabel: editing ? `Yes, change to ${money(value)}` : `Yes, ${money(value)} is right`,
  };
}
