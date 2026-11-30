import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate } from '@/shared/lib/dates';

import { planAutoDebits } from './autoDebit';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const spotify = {
  amountMinor: 599,
  currency: RSD,
  period: 'month' as const,
  anchorDay: 5,
  nextDate: asIsoDate('2026-11-05'),
};
const rsdWallet = { currency: RSD, fxFeeBp: 0 };

describe('planAutoDebits', () => {
  it('waits until the date', () =>
    expect(planAutoDebits(spotify, rsdWallet, asIsoDate('2026-11-04'), null)).toBeNull());

  it('debits on the date and moves to the next period', () => {
    const plan = planAutoDebits(spotify, rsdWallet, asIsoDate('2026-11-05'), null);
    expect(plan?.debits).toEqual([{ date: '2026-11-05', amountMinor: 599, paid: null }]);
    expect(plan?.nextDate).toBe('2026-12-05');
  });

  it('records every missed charge on its own date', () => {
    const plan = planAutoDebits(spotify, rsdWallet, asIsoDate('2027-01-10'), null);
    expect(plan?.debits.map((d) => d.date)).toEqual(['2026-11-05', '2026-12-05', '2027-01-05']);
    expect(plan?.nextDate).toBe('2027-02-05');
  });

  it('converts into the wallet currency with its fee', () => {
    const plan = planAutoDebits(
      { ...spotify, amountMinor: 1000, currency: EUR },
      { currency: RSD, fxFeeBp: 100 },
      asIsoDate('2026-11-05'),
      { base: EUR, rates: { RSD: 117 } },
    );
    // 10 EUR × 117 = 1 170 RSD, +1 % = 1 181,7 → 1 182.
    expect(plan?.debits[0]).toEqual({
      date: '2026-11-05',
      amountMinor: 1182,
      paid: { amountMinor: 1000, currency: EUR },
    });
  });

  it('waits for a rate instead of skipping a charge', () =>
    expect(
      planAutoDebits({ ...spotify, currency: EUR }, rsdWallet, asIsoDate('2026-11-05'), null),
    ).toBeNull());
});
