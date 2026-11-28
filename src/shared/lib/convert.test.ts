import { describe, expect, it } from '@jest/globals';
import { convert, sumInBase, type Rates } from './convert';
import { asCurrencyCode } from './currency';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const RUB = asCurrencyCode('RUB');
const GBP = asCurrencyCode('GBP');

const rates: Rates = { base: EUR, rates: { EUR: 1, RSD: 117.62, RUB: 90.17 } };

describe('convert', () => {
  it('returns the same amount for the same currency, even without rates', () =>
    expect(convert({ amountMinor: 500, currency: RSD }, RSD, null)).toBe(500));

  it('converts EUR to RSD', () =>
    expect(convert({ amountMinor: 1299, currency: EUR }, RSD, rates)).toBe(1528));

  it('converts between two non-base currencies', () =>
    expect(convert({ amountMinor: 39900, currency: RUB }, RSD, rates)).toBe(520));

  it('returns null without rates', () =>
    expect(convert({ amountMinor: 1299, currency: EUR }, RSD, null)).toBeNull());

  it('returns null for a missing rate', () =>
    expect(convert({ amountMinor: 1000, currency: GBP }, RSD, rates)).toBeNull());
});

describe('sumInBase', () => {
  it('is exact when everything is in the base currency', () =>
    expect(
      sumInBase(
        [
          { amountMinor: 150, currency: RSD },
          { amountMinor: 200, currency: RSD },
        ],
        RSD,
        rates,
      ),
    ).toEqual({ totalMinor: 350, approx: false, partial: false }));

  it('marks converted totals as approximate', () =>
    expect(
      sumInBase(
        [
          { amountMinor: 150, currency: RSD },
          { amountMinor: 1299, currency: EUR },
        ],
        RSD,
        rates,
      ),
    ).toEqual({ totalMinor: 1678, approx: true, partial: false }));

  it('skips amounts without a rate and marks the total partial', () =>
    expect(
      sumInBase(
        [
          { amountMinor: 150, currency: RSD },
          { amountMinor: 1299, currency: EUR },
        ],
        RSD,
        null,
      ),
    ).toEqual({ totalMinor: 150, approx: false, partial: true }));
});
