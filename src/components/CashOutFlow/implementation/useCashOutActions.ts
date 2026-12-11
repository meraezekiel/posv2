import { useCallback, useState } from 'react';

import type { CashOut } from '@/domain/cashout';
import { money } from '@/domain/catalog';
import { daysAgo } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { useUiStore } from '@/store/ui-store';

import type { CashOutMode } from './useCashOutFlowHandler';

/**
 * Starting a cash out, an edit or a void from any screen. Only the owner can,
 * only for today's entries and only while the day is open, and each one goes
 * through the PIN in CashOutFlow. Everyone else can look but not touch.
 */
export function useCashOutActions() {
  const { role, today, todayClose, showGlobalToast } = usePosStore();
  const { askConfirm } = useUiStore();
  const [flow, setFlow] = useState<CashOutMode | null>(null);

  const isOwner = role === 'owner';
  const canAct = useCallback(
    (c: CashOut) => isOwner && !todayClose && !c.voidedAt && daysAgo(c.at, today) === 0,
    [isOwner, today, todayClose],
  );

  const startNew = useCallback(() => {
    if (todayClose) return showGlobalToast('Today is closed — nothing more can be taken out');
    if (!isOwner) return showGlobalToast('Cashiers can’t do this — ask the owner');
    setFlow({ kind: 'new' });
  }, [isOwner, showGlobalToast, todayClose]);

  const edit = useCallback(
    (c: CashOut) => {
      if (canAct(c)) setFlow({ kind: 'edit', entry: c });
    },
    [canAct],
  );

  const askVoid = useCallback(
    (c: CashOut) => {
      if (!canAct(c)) return;
      askConfirm({
        title: 'Void this cash out?',
        body: `${money(c.amount)} · ${c.reason}. It stays on the list, marked voided with your name and the time, and the expected cash goes back up. You will need the PIN.`,
        label: 'Void it',
        action: () => setFlow({ kind: 'void', entry: c }),
      });
    },
    [askConfirm, canAct],
  );

  return { flow, close: useCallback(() => setFlow(null), []), canAct, startNew, edit, askVoid };
}
