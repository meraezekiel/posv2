import { plural } from './catalog';
import type { PersistedState } from '@/store/persistence';

import { clockLabel, dateLabel, dayKey, dayLabel, daysAgo } from './sales';

/**
 * A backup is one JSON file holding everything the app saves. Product photos
 * and the logo stay on the phone: the file names them but doesn't carry them.
 */
const BACKUP_APP = 'posv2';
const BACKUP_VERSION = 1;

export type BackupFile = {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: number;
  data: PersistedState;
};

export function makeBackup(data: PersistedState, now: number): { fileName: string; text: string } {
  const file: BackupFile = { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now, data };
  return { fileName: `posv2-backup-${dayKey(now)}.json`, text: JSON.stringify(file, null, 1) };
}

export type ReadBackup = { ok: true; backup: BackupFile } | { ok: false; error: string };

/** Checks a picked file is one of ours before anything on the phone is touched. */
export function readBackup(text: string): ReadBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'That file isn’t a backup — it can’t be read.' };
  }
  const file = parsed as Partial<BackupFile> | null;
  if (!file || file.app !== BACKUP_APP || typeof file.data !== 'object' || !file.data) {
    return { ok: false, error: 'That file isn’t a backup from this app.' };
  }
  if ((file.version ?? 0) > BACKUP_VERSION) {
    return { ok: false, error: 'That backup is from a newer version of the app. Update the app first.' };
  }
  const data = file.data as Partial<PersistedState>;
  if (!Array.isArray(data.products) || !Array.isArray(data.sales)) {
    return { ok: false, error: 'That backup is missing its products or sales.' };
  }
  return { ok: true, backup: file as BackupFile };
}

export function backupSummary(backup: BackupFile): string {
  const { data } = backup;
  const store = data.store?.name ? `${data.store.name} · ` : '';
  return `${store}${plural(data.products.length, 'product')} · ${plural(data.sales.length, 'sale')} · made ${dateLabel(backup.exportedAt)} ${clockLabel(backup.exportedAt)}`;
}

/** "Last backup today 3:12 PM" from the stored value (epoch ms as text, or 'never'). */
export function lastBackupLabel(value: string, today: string): string {
  const ms = Number(value);
  if (!value || value === 'never' || !Number.isFinite(ms) || ms <= 0) return 'Never backed up';
  return `Last backup ${dayLabel(daysAgo(ms, today)).toLowerCase()} ${clockLabel(ms)}`;
}
