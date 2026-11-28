import { describe, expect, it } from '@jest/globals';

import { isStale, parseRatesResponse } from './model';

const now = new Date('2026-11-29T10:00:00Z');

describe('parseRatesResponse', () => {
  it('accepts a valid body', () => {
    const cache = parseRatesResponse(
      { result: 'success', base_code: 'EUR', rates: { EUR: 1, RSD: 117.62 } },
      now,
    );
    expect(cache).toEqual({
      base: 'EUR',
      rates: { EUR: 1, RSD: 117.62 },
      fetchedAt: '2026-11-29T10:00:00.000Z',
    });
  });

  it.each([
    ['an error result', { result: 'error', 'error-type': 'unsupported-code' }],
    ['a different base', { result: 'success', base_code: 'USD', rates: { USD: 1 } }],
    ['a negative rate', { result: 'success', base_code: 'EUR', rates: { RSD: -1 } }],
    ['a non-object', 'nope'],
  ])('rejects %s', (_, body) => expect(parseRatesResponse(body, now)).toBeNull());
});

describe('isStale', () => {
  const cache = (fetchedAt: string) => ({
    base: 'EUR' as never,
    rates: {},
    fetchedAt,
  });

  it('is stale without a cache', () => expect(isStale(null, now)).toBe(true));
  it('is fresh within a day', () =>
    expect(isStale(cache('2026-11-29T01:00:00Z'), now)).toBe(false));
  it('is stale after a day', () => expect(isStale(cache('2026-11-28T09:00:00Z'), now)).toBe(true));
  it('is stale when fetchedAt is in the future (clock changed)', () =>
    expect(isStale(cache('2026-12-01T00:00:00Z'), now)).toBe(true));
});
