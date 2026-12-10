import React from 'react';

import { CashOutSheet } from '../../EndOfDay/CashOutSheet/implementation/CashOutSheet';
import { PinSheet } from '../../PinSheet/implementation/PinSheet';
import { CashOutMode, useCashOutFlowHandler } from './useCashOutFlowHandler';

type Props = { mode: CashOutMode; onClose: () => void };

/** Owner PIN, then the form (a void needs only the PIN). Render it only while an action is under way. */
export function CashOutFlow({ mode, onClose }: Props) {
  const { purpose, pinDone, onPinSuccess, save, available, initial } = useCashOutFlowHandler({ mode, onClose });

  return pinDone ? (
    <CashOutSheet available={available} initial={initial} onCancel={onClose} onSave={save} />
  ) : (
    <PinSheet purpose={purpose} onCancel={onClose} onSuccess={onPinSuccess} />
  );
}
