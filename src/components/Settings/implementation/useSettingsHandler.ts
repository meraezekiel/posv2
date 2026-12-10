import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback } from 'react';

import { usePosStore } from '@/store/pos-store';

export type SettingsPage = 'printer' | 'scanner' | 'users' | 'backup' | 'dashboard';

const TITLES: Record<SettingsPage, string> = {
  printer: 'Printer',
  scanner: 'Scanner',
  users: 'Users and PINs',
  backup: 'Backup and restore',
  dashboard: 'Web dashboard',
};

export function useSettingsHandler() {
  const router = useRouter();
  const { page } = useLocalSearchParams<{ page?: string }>();
  const current = (page ?? 'printer') as SettingsPage;
  const { role } = usePosStore();

  return {
    back: useCallback(() => router.back(), [router]),
    title: TITLES[current] ?? 'Settings',
    page: current,
    /** PINs and the phone's data are owner-only, however the page was reached. */
    locked: role !== 'owner' && (current === 'users' || current === 'backup' || current === 'dashboard'),
  };
}
