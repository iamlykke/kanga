import { File, Paths } from 'expo-file-system';
import { StorageAccessFramework as SAF } from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { syncRecurring } from '@/entities/recurring/schedule';
import { DEVICE_ONLY_SETTINGS, settingsSchema } from '@/entities/settings/model';
import { isProNow } from '@/entities/pro/usePro';
import { useSettings } from '@/entities/settings/store';
import type { Db } from '@/shared/db/client';

import {
  backupFileName,
  buildBackup,
  filesToDelete,
  isDue,
  parseBackup,
  type Backup,
  type ParseResult,
} from './format';
import { readAllTables, replaceAllTables } from './repo';

/** Folders and automatic copies need Android's Storage Access Framework. */
export const canUseFolder = Platform.OS === 'android';

/** Persisted settings without this phone's own backup setup. */
function settingsSnapshot(): Record<string, unknown> {
  const parsed = settingsSchema.safeParse(useSettings.getState());
  if (!parsed.success) return {};
  const copy: Record<string, unknown> = { ...parsed.data };
  for (const key of DEVICE_ONLY_SETTINGS) delete copy[key];
  return copy;
}

function collect(db: Db, now: Date): Backup {
  return buildBackup(readAllTables(db), settingsSnapshot(), now);
}

let lastWrite: Promise<unknown> = Promise.resolve();

/**
 * Writes today's copy into the chosen folder and trims it to the newest five. A same-day copy is
 * replaced (SAF would otherwise add «(1)» to the name), so writes go one at a time: returning
 * from the folder picker starts the automatic copy together with the first one.
 */
export function backupToFolder(db: Db, now: Date = new Date()): Promise<boolean> {
  const write = lastWrite.then(() => writeToFolder(db, now));
  lastWrite = write;
  return write;
}

/** Any failure marks the folder as unavailable instead of throwing: this runs unattended. */
async function writeToFolder(db: Db, now: Date): Promise<boolean> {
  const dir = useSettings.getState().backupDirUri;
  if (!canUseFolder || !dir) return false;
  try {
    const name = backupFileName(now);
    const existing = await SAF.readDirectoryAsync(dir);
    for (const uri of existing.filter((u) => decodeURIComponent(u).endsWith(name))) {
      await SAF.deleteAsync(uri, { idempotent: true });
    }
    const uri = await SAF.createFileAsync(dir, name, 'application/json');
    await SAF.writeAsStringAsync(uri, JSON.stringify(collect(db, now)));
    for (const old of filesToDelete(await SAF.readDirectoryAsync(dir))) {
      await SAF.deleteAsync(old, { idempotent: true });
    }
    useSettings.getState().setBackup({ lastBackupAt: now.toISOString(), backupError: false });
    return true;
  } catch (e) {
    console.warn('[backup] folder write failed', e);
    useSettings.getState().setBackup({ backupError: true });
    return false;
  }
}

/** On start and return to the app: a copy once a week, if a folder is set and there is data. */
export async function autoBackupIfDue(db: Db, now: Date = new Date()): Promise<void> {
  const { backupDirUri, autoBackup, lastBackupAt } = useSettings.getState();
  // «Автокопия» is a Pro feature; manual copies stay free.
  if (!isProNow() || !canUseFolder || !backupDirUri || !autoBackup || !isDue(lastBackupAt, now)) {
    return;
  }
  if (readAllTables(db).wallets.length === 0) return; // nothing worth copying yet
  await backupToFolder(db, now);
}

/** «Выбрать папку»: asks Android for lasting access, then makes the first copy right away. */
export async function pickBackupFolder(db: Db): Promise<boolean> {
  if (!canUseFolder) return false;
  const result = await SAF.requestDirectoryPermissionsAsync();
  if (!result.granted) return false;
  useSettings.getState().setBackup({ backupDirUri: result.directoryUri, backupError: false });
  return backupToFolder(db);
}

/**
 * «Сделать копию сейчас»: the system share sheet with today's file; the folder gets it too. Only
 * the folder copy counts as the last one: Android doesn't say whether a shared file was saved.
 */
export async function shareBackup(db: Db, now: Date = new Date()): Promise<void> {
  const file = new File(Paths.cache, backupFileName(now));
  if (file.exists) file.delete();
  file.create();
  await file.write(JSON.stringify(collect(db, now)));
  await backupToFolder(db, now);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}

/** «Восстановить из копии», step one: pick a file and check it. Null when the user cancels. */
export async function pickBackupFile(): Promise<ParseResult | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', '*/*'] });
  if (picked.canceled) return null;
  return parseBackup(await picked.result.text());
}

/**
 * Step two, after the user confirmed: all data and the shared settings come from the backup,
 * this phone's backup setup stays. Reminders are rescheduled for the restored payments.
 */
export async function restoreBackup(db: Db, backup: Backup): Promise<void> {
  replaceAllTables(db, backup.tables);
  const current = useSettings.getState();
  const merged = settingsSchema.safeParse({ ...settingsSchema.parse(current), ...backup.settings });
  if (merged.success) {
    const next: Record<string, unknown> = { ...merged.data };
    for (const key of DEVICE_ONLY_SETTINGS) delete next[key];
    // Pro given to this phone or to the backup's phone stays: a restore never takes it away.
    next.earlyPro = current.earlyPro || merged.data.earlyPro;
    useSettings.setState(next);
  }
  await syncRecurring(db);
}
