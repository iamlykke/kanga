import { expect, it, jest } from '@jest/globals';

import { useSettings } from '@/entities/settings/store';

import { grantEarlyProIfEligible } from './early';
import { isProNow } from './usePro';

jest.mock('@/shared/config/store', () => ({ IS_RUSTORE: true }));
jest.mock('expo-application', () => ({ getInstallationTimeAsync: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

it('opens everything in RuStore without saving Pro, so a backup cannot bring it to Google Play', async () => {
  await grantEarlyProIfEligible(null);
  expect(isProNow()).toBe(true);
  expect(useSettings.getState().earlyPro).toBe(false);
});
