import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';

import { monthlyCost } from './total';

const RSD = asCurrencyCode('RSD');

describe('monthlyCost', () => {
  it('brings weeks and years to a month', () => {
    const total = monthlyCost(
      [
        { amountMinor: 1000, currency: RSD, period: 'week' },
        { amountMinor: 12000, currency: RSD, period: 'year' },
        { amountMinor: 500, currency: RSD, period: 'month' },
      ],
      RSD,
      null,
    );
    expect(total).toEqual({ totalMinor: 4333 + 1000 + 500, approx: false, partial: false });
  });
});
