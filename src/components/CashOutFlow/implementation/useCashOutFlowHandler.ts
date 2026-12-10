import { useCallback, useState } from 'react';

import type { CashOut, CashOutReason } from '@/domain/cashout';
import { money } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';
import { useDrawer } from '@/store/use-drawer';

/** What the flow is for: a new cash out, a change to one, or voiding one. */
export type CashOutMode = { kind: 'new' } | { kind: 'edit'; entry: CashOut } | { kind: 'void'; entry: CashOut };

type Args = { mode: CashOutMode; onClose: () => void };

/**
 * Every cash out action goes through the owner PIN, so each one is tied to the
 * owner in the audit trail. It is mounted only while open, so it starts at the PIN.
 */
export function useCashOutFlowHandler({ mode, onClose }: Args) {
  const { recordCashOut, editCashOut, voidCashOut, showGlobalToast } = usePosStore();
  const { expectedNow } = useDrawer();
  const [pinDone, setPinDone] = useState(false);

  const purpose = mode.kind === 'new' ? 'cashout' : mode.kind === 'edit' ? 'cashout-edit' : 'cashout-void';

  const onPinSuccess = useCallback(() => {
    if (mode.kind === 'void') {
      // The PIN is the confirmation for a void: nothing more to fill in.
      voidCashOut(mode.entry.id);
      showGlobalToast(`Cash out voided · ${money(mode.entry.amount)} · kept in the audit trail`);
      onClose();
      return;
    }
    setPinDone(true);
  }, [mode, onClose, showGlobalToast, voidCashOut]);

  const save = useCallback(
    (amount: number, reason: CashOutReason, note: string, why: string) => {
      if (mode.kind === 'edit') {
        editCashOut(mode.entry.id, amount, reason, note, why);
        showGlobalToast(`Cash out changed to ${money(amount)} · original kept in the audit trail`);
      } else {
        recordCashOut(amount, reason, note);
        showGlobalToast(`Cash out recorded · ${money(amount)} · ${reason}`);
      }
      onClose();
    },
    [editCashOut, mode, onClose, recordCashOut, showGlobalToast],
  );

  return {
    purpose: purpose as 'cashout' | 'cashout-edit' | 'cashout-void',
    pinDone,
    onPinSuccess,
    save,
    // Editing: the old amount is already out of the drawer, so it counts as available again.
    available: mode.kind === 'edit' ? expectedNow + mode.entry.amount : expectedNow,
    initial:
      mode.kind === 'edit'
        ? { amount: mode.entry.amount, reason: mode.entry.reason, note: mode.entry.note }
        : undefined,
  };
}
