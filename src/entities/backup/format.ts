import { z } from 'zod';

import journal from '@/shared/db/migrations/meta/_journal.json';

/** Database schema version: the number of migrations applied. A backup carries the one it was made with. */
export const SCHEMA_VERSION = journal.entries.length;
export const BACKUP_FORMAT = 'kanga-backup';
export const BACKUP_VERSION = 1;
/** How many automatic copies stay in the folder. */
export const KEEP_BACKUPS = 5;
/** Days between automatic copies. */
export const BACKUP_EVERY_DAYS = 7;

type Row = Record<string, unknown>;

export interface BackupTables {
  wallets: Row[];
  categories: Row[];
  operations: Row[];
  recurringPayments: Row[];
  debts: Row[];
}

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  schema: number;
  createdAt: string;
  tables: BackupTables;
  /** Persisted settings as they were; device-only fields (backup folder) are left out. */
  settings: Row;
}

const rows = z.array(z.record(z.string(), z.unknown()));

const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().positive(),
  schema: z.number().int().positive(),
  createdAt: z.string(),
  tables: z.object({
    wallets: rows,
    categories: rows,
    operations: rows,
    recurringPayments: rows,
    debts: rows,
  }),
  settings: z.record(z.string(), z.unknown()),
});

export function buildBackup(tables: BackupTables, settings: Row, now: Date): Backup {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    schema: SCHEMA_VERSION,
    createdAt: now.toISOString(),
    tables,
    settings,
  };
}

export type ParseResult =
  { ok: true; backup: Backup } | { ok: false; reason: 'notKanga' | 'newer' | 'damaged' };

/**
 * Checks a file before anything is touched: it must be a Kanga backup, made by this version of
 * the database or an older one (older ones restore, missing fields take their defaults).
 */
export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'damaged' };
  }
  if (typeof json !== 'object' || json === null || (json as Row).format !== BACKUP_FORMAT) {
    return { ok: false, reason: 'notKanga' };
  }
  const parsed = backupSchema.safeParse(json);
  if (!parsed.success) return { ok: false, reason: 'damaged' };
  if (parsed.data.version > BACKUP_VERSION || parsed.data.schema > SCHEMA_VERSION) {
    return { ok: false, reason: 'newer' };
  }
  return { ok: true, backup: parsed.data as Backup };
}

/** «kanga-2026-12-01.json»: one name per day, sorts by date. */
export function backupFileName(now: Date): string {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `kanga-${d}.json`;
}

/** Whether an automatic copy is due: never made, or made `BACKUP_EVERY_DAYS` or more days ago. */
export function isDue(lastBackupAt: string | null, now: Date): boolean {
  if (!lastBackupAt) return true;
  const last = new Date(lastBackupAt);
  if (Number.isNaN(last.getTime())) return true;
  return now.getTime() - last.getTime() >= BACKUP_EVERY_DAYS * 24 * 60 * 60 * 1000;
}

/**
 * Which files in the folder to delete so that `KEEP_BACKUPS` copies remain: only Kanga backups
 * («kanga-YYYY-MM-DD.json», as SAF may report them inside a URI), oldest first. Anything else in
 * the folder is never touched.
 */
export function filesToDelete(uris: readonly string[], keep = KEEP_BACKUPS): string[] {
  const named = uris
    .map((uri) => ({
      uri,
      date: /kanga-(\d{4}-\d{2}-\d{2})\.json$/.exec(decodeURIComponent(uri))?.[1],
    }))
    .filter((f): f is { uri: string; date: string } => f.date !== undefined)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  return named.slice(keep).map((f) => f.uri);
}

/** Counts for the restore confirmation: «Кошельков 3, операций 412». */
export function backupSummary(backup: Backup) {
  return {
    createdAt: backup.createdAt,
    wallets: backup.tables.wallets.filter((w) => w.deletedAt === null || w.deletedAt === undefined)
      .length,
    operations: backup.tables.operations.length,
    recurring: backup.tables.recurringPayments.length,
  };
}
