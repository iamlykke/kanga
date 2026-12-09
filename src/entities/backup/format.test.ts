import { describe, expect, it } from '@jest/globals';

import {
  backupFileName,
  buildBackup,
  filesToDelete,
  isDue,
  parseBackup,
  SCHEMA_VERSION,
} from './format';

const tables = {
  wallets: [{ id: 'w1', name: 'Личный счёт', deletedAt: null }],
  categories: [{ id: 'food' }],
  operations: [{ id: 'o1', amountMinor: 100 }],
  recurringPayments: [],
  debts: [],
};
const now = new Date('2026-12-01T10:00:00Z');

describe('backup format', () => {
  it('round-trips: built, written as text, parsed back the same', () => {
    const backup = buildBackup(tables, { baseCurrency: 'RSD' }, now);
    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed).toEqual({ ok: true, backup });
  });

  it('refuses a file that is not JSON', () =>
    expect(parseBackup('{oops')).toEqual({ ok: false, reason: 'damaged' }));

  it('refuses JSON that is not a Kanga backup', () =>
    expect(parseBackup('{"hello":1}')).toEqual({ ok: false, reason: 'notKanga' }));

  it('refuses a Kanga backup with missing tables', () => {
    const broken = { ...buildBackup(tables, {}, now), tables: { wallets: [] } };
    expect(parseBackup(JSON.stringify(broken))).toEqual({ ok: false, reason: 'damaged' });
  });

  it('refuses a backup from a newer database', () => {
    const newer = { ...buildBackup(tables, {}, now), schema: SCHEMA_VERSION + 1 };
    expect(parseBackup(JSON.stringify(newer))).toEqual({ ok: false, reason: 'newer' });
  });

  it('accepts a backup from an older database', () => {
    const older = { ...buildBackup(tables, {}, now), schema: 1 };
    expect(parseBackup(JSON.stringify(older)).ok).toBe(true);
  });
});

describe('backup schedule and files', () => {
  it('names files by local date', () =>
    expect(backupFileName(new Date(2026, 11, 1, 23))).toBe('kanga-2026-12-01.json'));

  it('is due when never made or after 7 days', () => {
    expect(isDue(null, now)).toBe(true);
    expect(isDue('2026-11-25T10:00:00Z', now)).toBe(false);
    expect(isDue('2026-11-24T10:00:00Z', now)).toBe(true);
  });

  it('keeps the 5 newest Kanga files and never touches others', () => {
    const uris = [
      'content://x/kanga-2026-10-01.json',
      'content://x/kanga-2026-11-01.json',
      'content://x/notes.txt',
      'content://x/kanga-2026-10-15.json',
      'content://x/kanga-2026-11-15.json',
      'content://x/kanga-2026-11-24.json',
      'content://x/kanga-2026-12-01.json',
    ];
    expect(filesToDelete(uris)).toEqual(['content://x/kanga-2026-10-01.json']);
  });

  it('reads names from encoded SAF URIs', () =>
    expect(
      filesToDelete(
        Array.from(
          { length: 6 },
          (_, i) => `content://t/document/primary%3AKanga%2Fkanga-2026-11-0${i + 1}.json`,
        ),
      ),
    ).toEqual(['content://t/document/primary%3AKanga%2Fkanga-2026-11-01.json']));
});
