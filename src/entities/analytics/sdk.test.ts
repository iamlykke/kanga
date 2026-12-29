import { beforeEach, expect, it, jest } from '@jest/globals';

const mockCalls: unknown[] = [];
jest.mock('@appmetrica/react-native-analytics', () => ({
  __esModule: true,
  default: {
    activate: (config: unknown) => mockCalls.push(config),
    setDataSendingEnabled: (on: boolean) => mockCalls.push(on),
  },
}));

const load = (store: string) => {
  process.env.EXPO_PUBLIC_STORE = store;
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./sdk') as typeof import('./sdk');
};

beforeEach(() => {
  mockCalls.length = 0;
});

it('does nothing on its own or after a no', () => {
  load('rustore').applyStatsChoice(false);
  expect(mockCalls).toEqual([]);
});

it('starts once after a yes, without location or advertising id, then follows the switch', () => {
  const { applyStatsChoice } = load('rustore');
  applyStatsChoice(true);
  applyStatsChoice(false);
  applyStatsChoice(true);
  expect(mockCalls).toEqual([
    expect.objectContaining({ locationTracking: false, advIdentifiersTracking: false }),
    false,
    true,
  ]);
});

it('has no SDK in the Google Play build', () => {
  load('play').applyStatsChoice(true);
  expect(mockCalls).toEqual([]);
});
