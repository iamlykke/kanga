import { beforeEach, expect, it, jest } from '@jest/globals';

import { useSettings } from '@/entities/settings/store';
import type { Db } from '@/shared/db/client';

import { backupToFolder, shareBackup } from './service';

jest.mock('expo-file-system', () => ({
  Paths: { cache: '/cache' },
  File: class {
    uri = 'file:///cache/kanga.json';
    exists = false;
    create() {}
    write() {}
  },
}));
const mockFolder: string[] = [];
jest.mock('expo-file-system/legacy', () => ({
  StorageAccessFramework: {
    readDirectoryAsync: async () => [...mockFolder],
    // Like Android: a taken name gets «(1)» instead of replacing the file.
    createFileAsync: async (dir: string, name: string) => {
      const uri = `${dir}/${name}`;
      const free = mockFolder.includes(uri) ? uri.replace('.json', ' (1).json') : uri;
      mockFolder.push(free);
      return free;
    },
    writeAsStringAsync: async () => {},
    deleteAsync: async (uri: string) => {
      mockFolder.splice(mockFolder.indexOf(uri), 1);
    },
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
  mockFolder.length = 0;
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

it('two copies started together leave one file', async () => {
  useSettings.setState({ backupDirUri: 'content://folder' });
  await Promise.all([backupToFolder(db, now), backupToFolder(db, now)]);
  expect(mockFolder).toHaveLength(1);
});
