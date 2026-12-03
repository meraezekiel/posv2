import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { backupSummary, lastBackupLabel, makeBackup, readBackup } from '@/domain/backup';
import { pickTextFile, shareTextFile } from '@/domain/output';
import { usePosStore } from '@/store/pos-store';
import { useUiStore } from '@/store/ui-store';

export function useBackupSettingsHandler() {
  const router = useRouter();
  const {
    backupLast,
    setBackupLast,
    showGlobalToast,
    resetAll,
    loadSampleData,
    snapshot,
    restoreSnapshot,
    products,
    sales,
    today,
  } = usePosStore();
  const { askConfirm } = useUiStore();
  const [working, setWorking] = useState(false);

  const backup = useCallback(async () => {
    if (working) return;
    setWorking(true);
    try {
      const now = Date.now();
      // The file records this backup as the latest, so a restore shows the right date.
      const { fileName, text } = makeBackup({ ...snapshot(), backupLast: String(now) }, now);
      const result = await shareTextFile(fileName, text, 'application/json');
      if (result === 'unavailable') {
        showGlobalToast('Saving files isn’t available on this phone');
        return;
      }
      setBackupLast(String(now));
      showGlobalToast(
        result === 'downloaded' ? `${fileName} downloaded` : 'Backup ready — save it to Drive or send it to yourself',
      );
    } catch {
      showGlobalToast('Couldn’t write the backup — try again');
    } finally {
      setWorking(false);
    }
  }, [setBackupLast, showGlobalToast, snapshot, working]);

  /** Pick the file first, check it, then ask before anything is replaced. */
  const restore = useCallback(async () => {
    if (working) return;
    setWorking(true);
    try {
      const picked = await pickTextFile();
      if (!picked) return;
      const read = readBackup(picked.text);
      if (!read.ok) {
        showGlobalToast(read.error);
        return;
      }
      askConfirm({
        title: 'Restore this backup?',
        body: `${backupSummary(read.backup)}.\n\nEverything on this phone is replaced by it — sales rung up since then are lost. Everyone signs in again afterwards.`,
        label: 'Replace with the backup',
        action: () => {
          restoreSnapshot(read.backup.data);
          showGlobalToast('Backup restored · sign in again');
          router.replace('/login');
        },
      });
    } catch {
      showGlobalToast('Couldn’t open that file — try again');
    } finally {
      setWorking(false);
    }
  }, [askConfirm, restoreSnapshot, router, showGlobalToast, working]);

  return {
    state: lastBackupLabel(backupLast, today),
    sub: `${products.length} products · ${sales.length} sales · settings, users and Utang. Photos stay on this phone.`,
    working,
    backup: () => void backup(),
    restore: () => void restore(),
    /** A new store starts empty; sample products and sales are only for a demo. */
    loadSample: useCallback(
      () =>
        askConfirm({
          title: 'Load sample data?',
          body: 'Your products, sales, cart and held sales are replaced with sample ones for a demo. Use Start fresh to clear them again. Settings, users and PINs are kept.',
          label: 'Replace with sample data',
          action: () => {
            loadSampleData();
            showGlobalToast('Sample products and sales loaded');
          },
        }),
      [askConfirm, loadSampleData, showGlobalToast],
    ),
    /** Everything is kept on this phone, so there has to be a way to wipe it. */
    startFresh: useCallback(
      () =>
        askConfirm({
          title: 'Start fresh?',
          body: 'Products, sales, settings and the owner PIN are erased from this phone, and setup starts over. This cannot be undone.',
          label: 'Erase and start over',
          action: () => {
            resetAll();
            router.replace('/onboarding');
          },
        }),
      [askConfirm, resetAll, router],
    ),
  };
}
