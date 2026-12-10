import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';

import { plural } from '@/domain/catalog';
import { useCloudSync } from '@/cloud/cloud-sync';
import { lastBackupLabel } from '@/domain/backup';
import { clockLabel } from '@/domain/sales';
import { usePosStore } from '@/store/pos-store';

export function useMoreHandler() {
  const router = useRouter();
  const {
    products,
    vatEnabled,
    role,
    currentUser,
    showGlobalToast,
    store,
    categories,
    held,
    printer,
    scanner,
    users,
    backupLast,
    signOut,
    today,
  } = usePosStore();

  const cloud = useCloudSync();
  const dashboardSub =
    cloud.status === 'unavailable'
      ? 'Not set up in this build'
      : cloud.status === 'signed-out'
        ? 'Not connected · see sales from anywhere'
        : cloud.status === 'confirm'
          ? 'Waiting for you to confirm'
          : cloud.status === 'offline'
            ? 'Waiting for signal · will catch up'
            : cloud.status === 'error'
              ? 'Sync problem · tap to see'
              : cloud.lastSyncedAt
                ? `Synced ${clockLabel(cloud.lastSyncedAt)}`
                : 'Syncing…';

  const lowCount = useMemo(
    () => products.filter((p) => !p.quick && p.stock <= p.low).length,
    [products],
  );

  /**
   * Switching user goes back to the PIN screen. It used to flip owner and
   * cashier in place, which let a cashier become the owner without a PIN.
   */
  const switchUser = useCallback(() => {
    signOut();
    router.replace('/login');
  }, [router, signOut]);

  /** Rows that change the store's setup, PINs or data are the owner's alone. */
  const ownerOnly = useCallback(
    (open: () => void) => () => {
      if (role !== 'owner') {
        showGlobalToast('Owner only · sign in as the owner to change this');
        return;
      }
      open();
    },
    [role, showGlobalToast],
  );

  const groups = useMemo(
    () => [
      {
        title: 'Store',
        rows: [
          {
            label: 'Store profile',
            sub: `${store.name || "Aling Nena's Store"} · receipt header`,
            tap: ownerOnly(() => router.push('/onboarding')),
          },
          {
            label: 'Inventory',
            sub: `${plural(lowCount, 'item needs', 'items need')} restocking`,
            tap: () => router.push('/products/inventory'),
          },
          {
            label: 'Categories',
            sub: plural(categories.length, 'category', 'categories'),
            tap: () => router.push('/products/categories'),
          },
          {
            label: 'Held sales',
            sub: held.length ? `${held.length} parked` : 'none parked',
            tap: () => router.push('/sales/held'),
          },
          {
            label: 'Tax and currency',
            sub: vatEnabled ? 'PHP · VAT 12% inclusive' : 'PHP · no VAT',
            tap: ownerOnly(() => router.push('/onboarding')),
          },
        ],
      },
      {
        title: 'Hardware',
        rows: [
          {
            label: 'Printer',
            sub:
              printer.testedAt != null
                ? `Phone print service · ${printer.paper} mm`
                : `Not set up · ${printer.paper} mm paper`,
            tap: () => router.push({ pathname: '/more/settings', params: { page: 'printer' } }),
          },
          {
            label: 'Scanner',
            sub: `Camera · ${scanner.beep ? 'beep on' : 'silent'} · ${scanner.mode}`,
            tap: () => router.push({ pathname: '/more/settings', params: { page: 'scanner' } }),
          },
        ],
      },
      {
        title: 'Data and people',
        rows: [
          {
            label: 'Users and PINs',
            sub: plural(users.filter((u) => u.active).length, 'active user'),
            tap: ownerOnly(() =>
              router.push({ pathname: '/more/settings', params: { page: 'users' } }),
            ),
          },
          {
            label: 'Backup and restore',
            sub: lastBackupLabel(backupLast, today),
            tap: ownerOnly(() =>
              router.push({ pathname: '/more/settings', params: { page: 'backup' } }),
            ),
          },
          {
            label: 'Web dashboard',
            sub: dashboardSub,
            tap: ownerOnly(() =>
              router.push({ pathname: '/more/settings', params: { page: 'dashboard' } }),
            ),
          },
          {
            label: 'Phone setup help',
            sub: 'Battery saver and autostart',
            tap: () => showGlobalToast('Xiaomi / HyperOS guide'),
          },
          {
            label: 'Log out · switch user',
            sub: 'Back to the PIN screen',
            tap: () => {
              signOut();
              router.replace('/login');
            },
          },
        ],
      },
    ],
    [
      backupLast,
      dashboardSub,
      categories.length,
      held.length,
      lowCount,
      ownerOnly,
      printer.paper,
      printer.testedAt,
      router,
      scanner.beep,
      scanner.mode,
      showGlobalToast,
      today,
      signOut,
      store.name,
      users,
      vatEnabled,
    ],
  );

  return {
    initials: currentUser
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase(),
    userName: currentUser,
    userRole: role === 'cashier' ? 'Cashier · limited access' : 'Owner · full access',
    switchUser,
    groups,
  };
}
