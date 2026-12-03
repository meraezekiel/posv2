import { useCallback, useState } from 'react';

import { usePosStore } from '@/store/pos-store';

/** What the form is doing: adding a cashier, setting a cashier's PIN, or the owner's. */
export type UserFormMode =
  | { kind: 'add' }
  | { kind: 'pin'; index: number; name: string }
  | { kind: 'owner' };

type Args = {
  mode: UserFormMode;
  onDone: () => void;
};

const PIN_RE = /^\d{4}$/;

export function useUserFormHandler({ mode, onDone }: Args) {
  const { users, ownerPin, addCashier, setUserPin, setOwnerPin, showGlobalToast } = usePosStore();

  const [name, setName] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  /** Only digits, at most four — the keypad on a phone can still paste anything. */
  const digitsOnly = (value: string) => value.replace(/\D/g, '').slice(0, 4);

  const save = useCallback(() => {
    const trimmed = name.trim();
    if (mode.kind === 'add') {
      if (!trimmed) return setError('Type the cashier’s name');
      if (users.some((u) => u.name.toLowerCase() === trimmed.toLowerCase())) {
        return setError('Someone already has that name');
      }
    }
    if (mode.kind === 'owner' && currentPin !== ownerPin) {
      return setError('The current PIN is wrong');
    }
    if (!PIN_RE.test(pin)) return setError('The PIN must be exactly 4 digits');
    if (pin !== confirm) return setError('The two PINs don’t match');

    if (mode.kind === 'owner') {
      // A cashier who already knows this PIN could approve their own voids.
      if (users.some((u) => u.role === 'Cashier' && u.pin === pin)) {
        return setError('A cashier already uses that PIN · pick another');
      }
      setOwnerPin(pin);
      showGlobalToast('Owner PIN changed');
    } else {
      // The owner's PIN approves voids and refunds, so no cashier may share it.
      if (pin === ownerPin) return setError('That’s the owner’s PIN · pick another');
      if (mode.kind === 'add') {
        addCashier(trimmed, pin);
        showGlobalToast(`${trimmed} added · they sign in with their own PIN`);
      } else {
        setUserPin(mode.index, pin);
        showGlobalToast(`PIN set for ${mode.name}`);
      }
    }
    onDone();
  }, [
    addCashier,
    confirm,
    currentPin,
    mode,
    name,
    onDone,
    ownerPin,
    pin,
    setOwnerPin,
    setUserPin,
    showGlobalToast,
    users,
  ]);

  return {
    title:
      mode.kind === 'add'
        ? 'Add a cashier'
        : mode.kind === 'owner'
          ? 'Change the owner PIN'
          : `Set a PIN for ${mode.name}`,
    showName: mode.kind === 'add',
    showCurrent: mode.kind === 'owner',
    name,
    setName: (value: string) => {
      setName(value);
      setError(null);
    },
    currentPin,
    setCurrentPin: (value: string) => {
      setCurrentPin(digitsOnly(value));
      setError(null);
    },
    pin,
    setPin: (value: string) => {
      setPin(digitsOnly(value));
      setError(null);
    },
    confirm,
    setConfirm: (value: string) => {
      setConfirm(digitsOnly(value));
      setError(null);
    },
    error,
    save,
    saveLabel: mode.kind === 'add' ? 'Add cashier' : 'Save PIN',
  };
}
