import { useCallback, useState } from 'react';

import { CASH_OUT_REASONS, CashOutReason, cashOutProblem } from '@/domain/cashout';
import { money } from '@/domain/catalog';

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

  const save = useCallback(() => {
    if (!canSave) return;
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
    save,
  };
}
