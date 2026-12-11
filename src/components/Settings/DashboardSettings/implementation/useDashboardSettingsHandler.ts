import { useCallback, useState } from 'react';
import { Linking } from 'react-native';

import { plural } from '@/domain/catalog';
import { useCloudSync } from '@/cloud/cloud-sync';
import { cashOutSyncNote } from '@/cloud/cash-out-note';
import { clockLabel, dateLabel } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';
import { useUiStore } from '@/store/ui-store';

/** Where the owner opens the dashboard; set at build time, optional. */
const DASHBOARD_URL = process.env.EXPO_PUBLIC_DASHBOARD_URL ?? '';

export function useDashboardSettingsHandler() {
  const cloud = useCloudSync();
  const { showGlobalToast } = usePosStore();
  const { askConfirm } = useUiStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formInfo, setFormInfo] = useState<string | null>(null);

  const canSubmit = /\S+@\S+\.\S+/.test(email.trim()) && password.length >= 6 && !busy;

  const submit = useCallback(
    async (mode: 'in' | 'up') => {
      if (!canSubmit) return;
      setBusy(true);
      setFormError(null);
      const problem = mode === 'in' ? await cloud.signIn(email, password) : await cloud.signUp(email, password);
      setBusy(false);
      if (problem) setFormError(problem);
      else {
        setPassword('');
        showGlobalToast('Connected · sending your sales');
      }
    },
    [canSubmit, cloud, email, password, showGlobalToast],
  );

  // A reset email opens the web dashboard, so the link only exists once its address is set.
  const emailOk = /\S+@\S+\.\S+/.test(email.trim());
  const canReset = !!DASHBOARD_URL && emailOk && !busy;
  const forgotPassword = useCallback(async () => {
    if (!canReset) return;
    setBusy(true);
    setFormError(null);
    setFormInfo(null);
    const problem = await cloud.resetPassword(email, DASHBOARD_URL);
    setBusy(false);
    if (problem) setFormError(problem);
    else setFormInfo('Check your email for a link to choose a new password.');
  }, [canReset, cloud, email]);

  const pending = cloud.pending;
  const cashOutNote = cashOutSyncNote(cloud.cashOutsBehind, cloud.cashOutIssue);
  const baseStatus =
    cloud.status === 'syncing'
      ? 'Sending the latest sales and stock…'
      : cloud.status === 'synced' && cloud.lastSyncedAt
        ? `Up to date · last sent ${clockLabel(cloud.lastSyncedAt)}`
        : cloud.status === 'offline'
          ? 'No signal right now. Sales are kept on the phone and sent when it’s back.'
          : cloud.status === 'error'
            ? `Couldn’t send: ${cloud.error ?? 'unknown problem'}. It tries again every minute.`
            : '';
  // A gap in the cash out record is said out loud, never folded into "up to date".
  const statusLine = cashOutNote ? `${baseStatus}${baseStatus ? ' ' : ''}${cashOutNote}` : baseStatus;

  return {
    view:
      cloud.status === 'unavailable'
        ? ('unavailable' as const)
        : cloud.status === 'signed-out'
          ? ('form' as const)
          : cloud.status === 'confirm'
            ? ('confirm' as const)
            : ('linked' as const),
    email,
    setEmail,
    password,
    setPassword,
    busy,
    formError,
    formInfo,
    canSubmit,
    showForgot: !!DASHBOARD_URL,
    canReset,
    forgotPassword: () => void forgotPassword(),
    signIn: () => void submit('in'),
    signUp: () => void submit('up'),

    accountEmail: cloud.email ?? '',
    statusLine,
    problem: cloud.status === 'error' || cloud.status === 'offline' || !!cashOutNote,
    syncNow: cloud.syncNow,
    syncState:
      cloud.status === 'syncing' || cloud.status === 'offline' || cloud.status === 'error'
        ? cloud.status
        : cashOutNote
          ? ('error' as const)
          : ('synced' as const),

    pendingLine: pending
      ? `${pending.storeName ? `${pending.storeName} · ` : ''}${plural(pending.products, 'product')} · ${plural(pending.sales, 'sale')}${
          pending.syncedAt
            ? ` · last sent ${dateLabel(Date.parse(pending.syncedAt))} ${clockLabel(Date.parse(pending.syncedAt))}`
            : ''
        }`
      : '',
    confirmReplace: cloud.confirmReplace,

    dashboardUrl: DASHBOARD_URL,
    openDashboard: useCallback(() => {
      if (DASHBOARD_URL) void Linking.openURL(DASHBOARD_URL);
    }, []),

    disconnect: useCallback(
      () =>
        askConfirm({
          title: 'Disconnect the web dashboard?',
          body: 'This phone stops sending sales. Everything already online stays there, and everything on the phone stays here.',
          label: 'Disconnect',
          action: () => {
            void cloud.signOut();
            showGlobalToast('Dashboard disconnected');
          },
        }),
      [askConfirm, cloud, showGlobalToast],
    ),
    useOtherAccount: useCallback(() => void cloud.signOut(), [cloud]),
  };
}
