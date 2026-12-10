import React from 'react';

import { CashOutSheet } from '../../EndOfDay/CashOutSheet/implementation/CashOutSheet';
import { PinSheet } from '../../PinSheet/implementation/PinSheet';
import { useCashOutFlowHandler } from './useCashOutFlowHandler';

type Props = { onClose: () => void };

/** Owner PIN, then the cash-out form. Render it only while a cash out is being recorded. */
export function CashOutFlow({ onClose }: Props) {
  const { pinDone, onPinSuccess, save, available } = useCashOutFlowHandler({ onClose });

  return pinDone ? (
    <CashOutSheet available={available} onCancel={onClose} onSave={save} />
  ) : (
    <PinSheet purpose="cashout" onCancel={onClose} onSuccess={onPinSuccess} />
  );
}
