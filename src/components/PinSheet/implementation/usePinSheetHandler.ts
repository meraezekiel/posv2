import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { PIN_LOCK_MS, PIN_MAX_TRIES } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

import type { PinPurpose } from './PinSheet';

const WHY: Record<Exclude<PinPurpose, null>, string> = {
  void: 'Voiding a sale is owner-only. Enter the PIN to continue.',
  refund: 'Refunds are owner-only. Enter the PIN to continue.',
  settle: 'Recording an utang payment is owner-only. Enter the PIN to continue.',
  cashout: 'Taking cash out of the drawer is owner-only. Enter the PIN to continue.',
  'cashout-edit': 'Editing a cash out is owner-only and is kept in the audit trail. Enter the PIN to continue.',
  'cashout-void': 'Voiding a cash out is owner-only and is kept in the audit trail. Enter the PIN to continue.',
  oversell: 'This sale takes more than the shelf count shows. The owner has to allow it.',
};

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

type Args = {
  purpose: PinPurpose;
  onSuccess: (purpose: Exclude<PinPurpose, null>) => void;
};

export function usePinSheetHandler({ purpose, onSuccess }: Args) {
  const { ownerPin, showGlobalToast } = usePosStore();
  const [digits, setDigits] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const [locked, setLocked] = useState(false);
  const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Each time the sheet opens it starts clean, but the lockout survives.
  useEffect(() => {
    if (purpose) {
      setDigits('');
      setError(null);
    }
  }, [purpose]);

  useEffect(() => () => {
    if (lockTimer.current) clearTimeout(lockTimer.current);
  }, []);

  const check = useCallback(
    (entered: string) => {
      // The PIN the owner chose in setup — never a built-in default.
      if (ownerPin && entered === ownerPin) {
        setDigits('');
        setTries(0);
        setError(null);
        if (purpose) onSuccess(purpose);
        return;
      }
      const next = tries + 1;
      setDigits('');
      setTries(next);
      if (next >= PIN_MAX_TRIES) {
        setLocked(true);
        setError('Too many tries — locked for 30 seconds');
        lockTimer.current = setTimeout(() => {
          setLocked(false);
          setTries(0);
          setError(null);
        }, PIN_LOCK_MS);
      } else {
        setError(`Wrong PIN · ${PIN_MAX_TRIES - next} tries left`);
      }
    },
    [onSuccess, ownerPin, purpose, tries],
  );

  const press = useCallback(
    (label: string) => {
      if (locked) return;
      if (label === 'C') {
        setDigits('');
        setError(null);
        return;
      }
      if (label === '⌫') {
        setDigits((d) => d.slice(0, -1));
        return;
      }
      setDigits((d) => {
        const next = (d + label).slice(0, 4);
        if (next.length === 4) setTimeout(() => check(next), 140);
        return next;
      });
      setError(null);
    },
    [check, locked],
  );

  const keys = useMemo(
    () => KEYS.map((label) => ({ label, press: () => press(label) })),
    [press],
  );

  return {
    why: WHY[purpose ?? 'void'],
    dots: [0, 1, 2, 3].map((i) => digits.length > i),
    error,
    keys,
    forgot: useCallback(
      () => showGlobalToast('Owner PIN reset · answer the security question'),
      [showGlobalToast],
    ),
  };
}
