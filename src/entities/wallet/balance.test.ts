import { describe, expect, it } from '@jest/globals';

import type { Rates } from '@/shared/lib/convert';
import { asCurrencyCode } from '@/shared/lib/currency';

import { balancesByWallet, totalMoney, walletBalance, type KindTotal } from './balance';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const rates: Rates = { base: EUR, rates: { EUR: 1, RSD: 117.62 } };

describe('walletBalance', () => {
  it('is the starting amount without operations', () =>
    expect(walletBalance(50000, [])).toBe(50000));

  // quickstart.md scenario 1 and 2: 50 000 → top up 10 000 → set to 58 500 → spend 150.
  it('adds top-ups and corrections and subtracts expenses', () =>
    expect(
      walletBalance(50000, [
        { walletId: 'w', kind: 'topup', total: 10000 },
        { walletId: 'w', kind: 'adjustment', total: -1500 },
        { walletId: 'w', kind: 'expense', total: 150 },
      ]),
    ).toBe(58350));

  it('subtracts money sent away and adds money received by transfer', () =>
    expect(
      walletBalance(1000, [
        { walletId: 'w', kind: 'transfer_out', total: 300 },
        { walletId: 'w', kind: 'transfer_in', total: 50 },
      ]),
    ).toBe(750));

  it('can go negative', () =>
    expect(walletBalance(100, [{ walletId: 'w', kind: 'expense', total: 300 }])).toBe(-200));
});

describe('balancesByWallet', () => {
  it('keeps wallets apart and includes wallets without operations', () => {
    const totals: KindTotal[] = [
      { walletId: 'a', kind: 'expense', total: 500 },
      { walletId: 'b', kind: 'topup', total: 100 },
    ];
    const balances = balancesByWallet(
      [
        { id: 'a', initialMinor: 1000 },
        { id: 'b', initialMinor: 0 },
        { id: 'c', initialMinor: 42 },
      ],
      totals,
    );
    expect(Object.fromEntries(balances)).toEqual({ a: 500, b: 100, c: 42 });
  });
});

describe('totalMoney', () => {
  it('converts every wallet into the base currency', () => {
    const balances = new Map([
      ['rsd', 58350],
      ['eur', 124000],
    ]);
    expect(
      totalMoney(
        [
          { id: 'rsd', currency: RSD },
          { id: 'eur', currency: EUR },
        ],
        balances,
        RSD,
        rates,
      ),
    ).toEqual({ totalMinor: 58350 + 145849, approx: true, partial: false });
  });
});
