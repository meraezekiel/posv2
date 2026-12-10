import { useCallback, useState } from 'react';

import { CASH_OUT_REASONS, CashOutReason, cashOutProblem } from '@/domain/cashout';
import { money } from '@/domain/catalog';

type Args = {
  /** What the app expects to be in the drawer right now. */
  available: number;
  onSave: (amount: number, reason: CashOutReason, note: string) => void;
};

/** Mounted only while open, so every cash out starts from a clean form. */
export function useCashOutSheetHandler({ available, onSave }: Args) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState<CashOutReason>('Supplies');
  const [note, setNote] = useState('');

  const value = Number(amount);
  const problem = amount ? cashOutProblem(value) : null;
  const canSave = !!amount && !cashOutProblem(value);

  // Allowed, because the real drawer can hold more than the app knows about, but flagged.
  const overNote =
    canSave && value > available + 0.005
      ? `That is more than the ${money(Math.max(0, available))} the app expects in the drawer. Check the amount.`
      : null;

  const save = useCallback(() => {
    if (!canSave) return;
    onSave(value, reason, note);
  }, [canSave, note, onSave, reason, value]);

  return {
    amount,
    setAmount,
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
