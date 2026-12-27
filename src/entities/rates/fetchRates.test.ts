import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';

import { refreshRatesIfStale } from './fetchRates';
import { useRates } from './store';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const now = new Date('2026-11-29T12:00:00Z');
const goodBody = { result: 'success', base_code: 'EUR', rates: { EUR: 1, RSD: 117.2 } };

function mockFetch(impl: () => Promise<unknown>) {
  globalThis.fetch = jest.fn(impl) as unknown as typeof fetch;
}

describe('refreshRatesIfStale (quickstart scenario 8: offline)', () => {
  const realFetch = globalThis.fetch;
  beforeEach(() => {
    useRates.setState({ cache: null });
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('keeps no rates and does not throw on a fresh install without internet', async () => {
    mockFetch(() => Promise.reject(new TypeError('Network request failed')));
    await expect(refreshRatesIfStale(now)).resolves.toBeUndefined();
    expect(useRates.getState().cache).toBeNull();
  });

  it('keeps the last rates when offline later', async () => {
    const old = {
      base: asCurrencyCode('EUR'),
      rates: { EUR: 1, RSD: 117 },
      fetchedAt: '2026-11-20T12:00:00Z',
    };
    useRates.setState({ cache: old });
    mockFetch(() => Promise.reject(new TypeError('Network request failed')));
    await refreshRatesIfStale(now);
    expect(useRates.getState().cache).toEqual(old);
  });

  it('ignores a server error and an unexpected body', async () => {
    mockFetch(() => Promise.resolve({ ok: false, text: () => Promise.resolve('') }));
    await refreshRatesIfStale(now);
    mockFetch(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve('{"result":"error"}') }),
    );
    await refreshRatesIfStale(now);
    expect(useRates.getState().cache).toBeNull();
  });

  it('stores fresh rates when online, and skips the request while they are under a day old', async () => {
    mockFetch(() =>
      Promise.resolve({ ok: true, text: () => Promise.resolve(JSON.stringify(goodBody)) }),
    );
    await refreshRatesIfStale(now);
    expect(useRates.getState().cache?.rates.RSD).toBe(117.2);

    mockFetch(() => Promise.reject(new Error('should not be called')));
    await refreshRatesIfStale(new Date('2026-11-29T20:00:00Z'));
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });
});
