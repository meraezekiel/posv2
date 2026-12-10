import { useCallback, useState } from 'react';

import type { CashOutReason } from '@/domain/cashout';
import { money } from '@/domain/catalog';
import { usePosStore } from '@/store/pos-store';
import { useDrawer } from '@/store/use-drawer';

type Args = { onClose: () => void };

/**
 * Cash out from anywhere: the owner PIN first, then the form. It is mounted
 * only while open, so it always starts at the PIN step.
 */
export function useCashOutFlowHandler({ onClose }: Args) {
  const { recordCashOut, showGlobalToast } = usePosStore();
  const { expectedNow } = useDrawer();
  const [pinDone, setPinDone] = useState(false);

  const onPinSuccess = useCallback(() => setPinDone(true), []);

  const save = useCallback(
    (amount: number, reason: CashOutReason, note: string) => {
      recordCashOut(amount, reason, note);
      showGlobalToast(`Cash out recorded · ${money(amount)} · ${reason}`);
      onClose();
    },
    [onClose, recordCashOut, showGlobalToast],
  );

  return { pinDone, onPinSuccess, save, available: expectedNow };
}
