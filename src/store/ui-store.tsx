import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { PIN_LOCK_MS, PIN_MAX_TRIES } from '@/domain/sales';

/**
 * App-wide overlays: the confirmation dialog, the busy spinner and the owner-PIN lockout.
 * Kept apart from the POS data so screens can raise one from anywhere.
 */
export type ConfirmRequest = {
  title: string;
  body: string;
  label: string;
  action: () => void;
};

type UiStore = {
  confirmRequest: ConfirmRequest | null;
  askConfirm: (request: ConfirmRequest) => void;
  closeConfirm: () => void;

  busyLabel: string | null;
  runBusy: (label: string, ms: number, then?: () => void) => void;

  /**
   * Wrong owner-PIN tries, shared by every PIN sheet. Kept here rather than in
   * a sheet, so closing and reopening one can't reset the lockout.
   */
  pinTries: number;
  pinLocked: boolean;
  /** Counts a wrong PIN and locks after too many; returns the tries so far. */
  failPin: () => number;
  /** A right PIN starts the count again. */
  clearPinTries: () => void;
};

const UiStoreContext = createContext<UiStore | null>(null);

export function UiStoreProvider({ children }: { children: React.ReactNode }) {
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const busyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pinTries, setPinTries] = useState(0);
  const [pinLocked, setPinLocked] = useState(false);
  const triesRef = useRef(0);
  const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (lockTimer.current) clearTimeout(lockTimer.current);
    },
    [],
  );

  const runBusy = useCallback((label: string, ms: number, then?: () => void) => {
    if (busyTimer.current) clearTimeout(busyTimer.current);
    setBusyLabel(label);
    busyTimer.current = setTimeout(() => {
      setBusyLabel(null);
      then?.();
    }, ms);
  }, []);

  const failPin = useCallback(() => {
    const next = triesRef.current + 1;
    triesRef.current = next;
    setPinTries(next);
    if (next >= PIN_MAX_TRIES) {
      setPinLocked(true);
      if (lockTimer.current) clearTimeout(lockTimer.current);
      lockTimer.current = setTimeout(() => {
        triesRef.current = 0;
        setPinTries(0);
        setPinLocked(false);
      }, PIN_LOCK_MS);
    }
    return next;
  }, []);

  const clearPinTries = useCallback(() => {
    triesRef.current = 0;
    setPinTries(0);
  }, []);

  const value = useMemo<UiStore>(
    () => ({
      confirmRequest,
      askConfirm: setConfirmRequest,
      closeConfirm: () => setConfirmRequest(null),
      busyLabel,
      runBusy,
      pinTries,
      pinLocked,
      failPin,
      clearPinTries,
    }),
    [busyLabel, clearPinTries, confirmRequest, failPin, pinLocked, pinTries, runBusy],
  );

  return <UiStoreContext.Provider value={value}>{children}</UiStoreContext.Provider>;
}

export function useUiStore(): UiStore {
  const store = useContext(UiStoreContext);
  if (!store) throw new Error('useUiStore must be used inside <UiStoreProvider>');
  return store;
}
