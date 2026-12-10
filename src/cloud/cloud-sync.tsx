import type { Session } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { usePosStore } from '@/store/pos-store';

import { cloudConfigured, supabase } from './client';
import { cashOutRow, productRow, saleRow } from './rows';
import { CashOutIssue, SyncMemo, cashOutsNotSent, clearMemo, isOffline, loadMemo, pushAll, remoteSummary } from './sync';

/** How long after the last change a sync starts, so a burst of scans sends once. */
const DEBOUNCE_MS = 3000;
/** A cash out is audit data, so it leaves the phone quicker. */
const CASH_OUT_DEBOUNCE_MS = 800;
/** How often a failed or offline sync tries again. */
const RETRY_MS = 60000;

export type CloudStatus =
  | 'unavailable' // this build has no dashboard backend
  | 'signed-out'
  | 'confirm' // the account already holds data; the owner must agree to replace it
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'error';

export type RemoteSummary = { products: number; sales: number; storeName: string; syncedAt: string | null };

type CloudSync = {
  status: CloudStatus;
  email: string | null;
  lastSyncedAt: number | null;
  error: string | null;
  /** Cash outs the dashboard hasn't received after the last sync, and why. Never hidden. */
  cashOutsBehind: number;
  cashOutIssue: CashOutIssue;
  /** What is already online, while the owner decides whether to replace it. */
  pending: RemoteSummary | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  /** Emails a reset link that opens `redirectTo` (the web dashboard). Null when it was sent. */
  resetPassword: (email: string, redirectTo: string) => Promise<string | null>;
  confirmReplace: () => void;
  signOut: () => Promise<void>;
  syncNow: () => void;
};

const CloudSyncContext = createContext<CloudSync | null>(null);

function readable(error: unknown): string {
  const message = (error as { message?: string })?.message ?? String(error);
  if (/invalid login credentials/i.test(message)) return 'Wrong email or password.';
  if (/already registered|already been registered/i.test(message)) return 'That email already has an account — sign in instead.';
  if (/password should be at least/i.test(message)) return 'Use a password of at least 6 characters.';
  if (/email not confirmed/i.test(message)) return 'Open the confirmation email first, then sign in.';
  if (/rate limit|too many/i.test(message)) return 'Too many emails sent just now. Wait a few minutes and try again.';
  if (/rate limit|too many/i.test(message)) return 'Too many emails sent just now. Wait a few minutes and try again.';
  if (isOffline(error)) return 'No internet connection. Try again when the phone has signal.';
  return message;
}

export function CloudSyncProvider({ children }: { children: React.ReactNode }) {
  const { products, sales, cashOuts, store, vatEnabled, saleAmount, itemPrice, productName, hydrated } = usePosStore();

  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<CloudStatus>(cloudConfigured ? 'signed-out' : 'unavailable');
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<RemoteSummary | null>(null);
  const [cashOutsBehind, setCashOutsBehind] = useState(0);
  const [cashOutIssue, setCashOutIssue] = useState<CashOutIssue>(null);
  /** Set once this phone may write to the signed-in account. */
  const [linked, setLinked] = useState(false);
  const [tick, setTick] = useState(0);

  const memo = useRef<SyncMemo | null>(null);
  const running = useRef(false);
  const again = useRef(false);
  const lastCashSig = useRef('');
  /** A cash out changed and hasn't gone out yet: keep the short delay until a sync starts. */
  const cashPending = useRef(false);
  /** Cash outs last confirmed online, kept even when the rest of a sync fails. */
  const cashSent = useRef<Record<string, string> | null>(null);

  // Restore the saved session on launch and follow sign-in / sign-out.
  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => !cancelled && setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, []);

  // A newly signed-in account that already holds another phone's data needs the owner's OK first.
  useEffect(() => {
    if (!supabase) return;
    if (!session) {
      setLinked(false);
      setPending(null);
      setStatus('signed-out');
      // Nothing is syncing now, so there is no gap to warn about.
      cashSent.current = null;
      setCashOutsBehind(0);
      setCashOutIssue(null);
      return;
    }
    let cancelled = false;
    (async () => {
      memo.current = await loadMemo();
      cashSent.current = memo.current?.userId === session.user.id ? (memo.current.cashOuts ?? {}) : {};
      if (memo.current?.userId === session.user.id) {
        if (!cancelled) {
          setLinked(true);
          setStatus('syncing');
        }
        return;
      }
      try {
        const summary = await remoteSummary();
        if (cancelled) return;
        if (summary.products || summary.sales) {
          setPending(summary);
          setStatus('confirm');
        } else {
          setLinked(true);
          setStatus('syncing');
        }
      } catch (e) {
        if (cancelled) return;
        setError(readable(e));
        setStatus(isOffline(e) ? 'offline' : 'error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session]);

  const rows = useMemo(
    () => ({
      storeName: store.name,
      vatEnabled,
      products: products.map(productRow),
      sales: sales.map((s) => saleRow(s, saleAmount(s), itemPrice, (i) => i.name || productName(i.pid))),
      cashOuts: cashOuts.map(cashOutRow),
    }),
    [cashOuts, itemPrice, productName, products, saleAmount, sales, store.name, vatEnabled],
  );
  const latest = useRef(rows);
  useEffect(() => {
    latest.current = rows;
  }, [rows]);

  const run = useCallback(async () => {
    if (!session || !linked) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    setStatus('syncing');
    try {
      do {
        again.current = false;
        cashPending.current = false;
        const result = await pushAll(session.user.id, latest.current, memo.current, (pushed) => {
          // Known as soon as cash outs are sent, before products and sales.
          cashSent.current = pushed.sent;
          setCashOutsBehind(pushed.behind);
          setCashOutIssue(pushed.issue);
        });
        memo.current = result.memo;
      } while (again.current);
      setLastSyncedAt(Date.now());
      setError(null);
      setStatus('synced');
    } catch (e) {
      setError(readable(e));
      setStatus(isOffline(e) ? 'offline' : 'error');
      // Offline or failing: still say how many cash outs are only on this phone.
      const behind = cashOutsNotSent(latest.current.cashOuts, cashSent.current ?? memo.current?.cashOuts);
      setCashOutsBehind(behind);
      if (!behind) setCashOutIssue(null);
    } finally {
      running.current = false;
    }
  }, [linked, session]);

  // Sync shortly after any change, once linked.
  useEffect(() => {
    if (!hydrated || !session || !linked) return;
    // A new or changed cash out goes out fast; everything else waits out the burst.
    const cashSig = rows.cashOuts.map((c) => c.id + c.status + c.events.length).join();
    if (lastCashSig.current !== cashSig) cashPending.current = true;
    lastCashSig.current = cashSig;
    // Stays short until a sync actually starts, even if other changes restart the timer.
    const timer = setTimeout(() => void run(), cashPending.current ? CASH_OUT_DEBOUNCE_MS : DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [hydrated, linked, rows, run, session, tick]);

  // While offline or failing, keep trying in the background.
  useEffect(() => {
    if (status !== 'offline' && status !== 'error') return;
    const timer = setInterval(() => setTick((n) => n + 1), RETRY_MS);
    return () => clearInterval(timer);
  }, [status]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'The web dashboard is not set up in this build.';
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return e ? readable(e) : null;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    if (!supabase) return 'The web dashboard is not set up in this build.';
    const { data, error: e } = await supabase.auth.signUp({ email: email.trim(), password });
    if (e) return readable(e);
    // Projects that confirm emails return no session until the link is opened.
    return data.session ? null : 'Check your email and open the confirmation link, then sign in here.';
  }, []);

  const resetPassword = useCallback(async (email: string, redirectTo: string) => {
    if (!supabase) return 'The web dashboard is not set up in this build.';
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    return e ? readable(e) : null;
  }, []);

  const signOut = useCallback(async () => {
    await clearMemo();
    memo.current = null;
    cashSent.current = null;
    setLastSyncedAt(null);
    setError(null);
    setCashOutsBehind(0);
    setCashOutIssue(null);
    await supabase?.auth.signOut();
  }, []);

  const value = useMemo<CloudSync>(
    () => ({
      status,
      email: session?.user.email ?? null,
      lastSyncedAt,
      error,
      cashOutsBehind,
      cashOutIssue,
      pending,
      signIn,
      signUp,
      resetPassword,
      confirmReplace: () => {
        setPending(null);
        setLinked(true);
        setStatus('syncing');
      },
      signOut,
      syncNow: () => setTick((n) => n + 1),
    }),
    [cashOutIssue, cashOutsBehind, error, lastSyncedAt, pending, resetPassword, session, signIn, signOut, signUp, status],
  );

  return <CloudSyncContext.Provider value={value}>{children}</CloudSyncContext.Provider>;
}

export function useCloudSync(): CloudSync {
  const value = useContext(CloudSyncContext);
  if (!value) throw new Error('useCloudSync must be used inside <CloudSyncProvider>');
  return value;
}
