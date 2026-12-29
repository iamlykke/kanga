import { beforeEach, expect, it, jest } from '@jest/globals';

const calls: string[] = [];
jest.mock('yandex-mobile-ads', () => ({
  MobileAds: {
    setUserConsent: (on: boolean) => calls.push(`consent:${on}`),
    initialize: () => {
      calls.push('initialize');
      return Promise.resolve();
    },
  },
}));

const load = (store: string, ads = 'on') => {
  process.env.EXPO_PUBLIC_STORE = store;
  process.env.EXPO_PUBLIC_ADS = ads;
  jest.resetModules();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('./sdk') as typeof import('./sdk');
};

beforeEach(() => {
  calls.length = 0;
});

it('does not start the SDK on its own', () => {
  load('rustore');
  expect(calls).toEqual([]);
});

it('passes the answer before starting, and starts once', () => {
  const { applyAdChoice } = load('rustore');
  applyAdChoice(false);
  applyAdChoice(true);
  expect(calls).toEqual(['consent:false', 'initialize', 'consent:true']);
});

it.each([
  ['play', 'on'],
  ['rustore', ''],
])('has no SDK in the %s build with ads "%s"', (store, ads) => {
  const { adsSdk, applyAdChoice } = load(store, ads);
  applyAdChoice(true);
  expect(adsSdk).toBeNull();
  expect(calls).toEqual([]);
});
