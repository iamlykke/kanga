import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';

import { refreshRatesIfStale } from './fetchRates';
import { parseCbrResponse } from './model';
import { useRates } from './store';

jest.mock('@/shared/config/store', () => ({ IS_RUSTORE: true }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const now = new Date('2026-12-22T12:00:00Z');
const valute = (code: string, nominal: number, value: string) =>
  `<Valute ID="R1"><CharCode>${code}</CharCode><Nominal>${nominal}</Nominal><Value>${value}</Value></Valute>`;
const xml = `<ValCurs>${valute('EUR', 1, '90,0000')}${valute('RSD', 100, '75,0000')}</ValCurs>`;
const world = JSON.stringify({
  result: 'success',
  base_code: 'EUR',
  rates: { EUR: 1, RSD: 117, RUB: 89, MXN: 21 },
});

const realFetch = globalThis.fetch;
function answer(cbr: string | null, other: string | null) {
  globalThis.fetch = jest.fn((url: string) => {
    const body = url.includes('cbr.ru') ? cbr : other;
    return body === null
      ? Promise.reject(new TypeError('Network request failed'))
      : Promise.resolve({ ok: true, text: () => Promise.resolve(body) });
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  useRates.setState({ cache: null });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

it('counts the nominal and turns roubles into rates per euro', () => {
  expect(parseCbrResponse(xml, now)?.rates).toEqual({ EUR: 1, RUB: 90, RSD: 120 });
  expect(parseCbrResponse('<html>blocked</html>', now)).toBeNull();
});

it('prefers the Bank of Russia and takes only missing currencies elsewhere', async () => {
  answer(xml, world);
  await refreshRatesIfStale(now);
  expect(useRates.getState().cache?.rates).toEqual({ EUR: 1, RUB: 90, RSD: 120, MXN: 21 });
});

it('uses the other service when the Bank of Russia does not answer', async () => {
  answer(null, world);
  await refreshRatesIfStale(now);
  expect(useRates.getState().cache?.rates.RUB).toBe(89);
});

it('keeps the last rate of a missing currency when only the Bank of Russia answers', async () => {
  const old = { base: asCurrencyCode('EUR'), rates: { MXN: 20, RUB: 80 }, fetchedAt: '2026-12-01' };
  useRates.setState({ cache: old });
  answer(xml, null);
  await refreshRatesIfStale(now);
  expect(useRates.getState().cache?.rates).toEqual({ EUR: 1, RUB: 90, RSD: 120, MXN: 20 });
});
