import { beforeEach, expect, it, jest } from '@jest/globals';

import { useSettings } from '@/entities/settings/store';
import type { Db } from '@/shared/db/client';

import { shareBackup } from './service';

jest.mock('expo-file-system', () => ({
  Paths: { cache: '/cache' },
  File: class {
    uri = 'file:///cache/kanga.json';
    exists = false;
    create() {}
    write() {}
  },
}));
jest.mock('expo-file-system/legacy', () => ({
  StorageAccessFramework: {
    readDirectoryAsync: async () => [],
    createFileAsync: async () => 'content://folder/kanga.json',
    writeAsStringAsync: async () => {},
    deleteAsync: async () => {},
  },
}));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-sharing', () => ({ shareAsync: async () => {} }));
jest.mock('@/entities/recurring/schedule', () => ({ syncRecurring: async () => {} }));
jest.mock('./repo', () => ({
  readAllTables: () => ({
    wallets: [],
    categories: [],
    operations: [],
    recurringPayments: [],
    debts: [],
  }),
}));
jest.mock('react-native/Libraries/Utilities/Platform', () => ({
  __esModule: true,
  default: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
}));

const db = {} as Db;
const now = new Date('2026-12-27T12:00:00.000Z');

beforeEach(() => {
  useSettings.setState({ backupDirUri: null, lastBackupAt: null });
});

it('a shared file alone is not a saved copy: the share sheet may have been dismissed', async () => {
  await shareBackup(db, now);
  expect(useSettings.getState().lastBackupAt).toBeNull();
});

it('with a folder, the copy written there counts as the last one', async () => {
  useSettings.setState({ backupDirUri: 'content://folder' });
  await shareBackup(db, now);
  expect(useSettings.getState().lastBackupAt).toBe(now.toISOString());
});
