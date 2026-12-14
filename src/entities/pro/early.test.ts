import { beforeEach, expect, it, jest } from '@jest/globals';

import { getInstallationTimeAsync } from 'expo-application';

import { useSettings } from '@/entities/settings/store';

import { grantEarlyProIfEligible } from './early';

jest.mock('expo-application', () => ({ getInstallationTimeAsync: jest.fn() }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const installTime = getInstallationTimeAsync as jest.MockedFunction<
  typeof getInstallationTimeAsync
>;
const cutoff = new Date('2027-03-01T00:00:00Z');

beforeEach(() => {
  useSettings.setState({ earlyPro: false });
  installTime.mockReset();
});

it('grants Pro to everyone while there is no cutoff, without asking for the install time', async () => {
  await grantEarlyProIfEligible(null);
  expect(useSettings.getState().earlyPro).toBe(true);
  expect(installTime).not.toHaveBeenCalled();
});

it('grants Pro to an install before the cutoff', async () => {
  installTime.mockResolvedValue(new Date('2026-12-01'));
  await grantEarlyProIfEligible(cutoff);
  expect(useSettings.getState().earlyPro).toBe(true);
});

it('does not grant Pro to a later install, or when the install time fails', async () => {
  installTime.mockResolvedValue(new Date('2027-04-01'));
  await grantEarlyProIfEligible(cutoff);
  expect(useSettings.getState().earlyPro).toBe(false);

  installTime.mockRejectedValue(new Error('no'));
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await grantEarlyProIfEligible(cutoff);
  expect(useSettings.getState().earlyPro).toBe(false);
});

it('never takes Pro away once given', async () => {
  useSettings.setState({ earlyPro: true });
  installTime.mockResolvedValue(new Date('2027-04-01'));
  await grantEarlyProIfEligible(cutoff);
  expect(useSettings.getState().earlyPro).toBe(true);
  expect(installTime).not.toHaveBeenCalled();
});
