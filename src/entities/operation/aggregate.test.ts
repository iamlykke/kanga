import { describe, expect, it } from '@jest/globals';

import type { Rates } from '@/shared/lib/convert';
import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate } from '@/shared/lib/dates';

import {
  categoryShares,
  groupByDay,
  monthSpent,
  roundToHundred,
  type MonthExpense,
} from './aggregate';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const GEL = asCurrencyCode('GEL');
const rates: Rates = { base: EUR, rates: { EUR: 1, RSD: 117 } };

let seq = 0;
function expense(
  amountMinor: number,
  categoryId: string,
  opts: Partial<MonthExpense> = {},
): MonthExpense {
  seq++;
  return {
    id: `e${seq}`,
    amountMinor,
    date: asIsoDate('2026-11-20'),
    note: null,
    currency: RSD,
    walletName: 'Личный счёт',
    paidAmountMinor: null,
    paidCurrency: null,
    categoryId,
    categoryName: categoryId,
    categoryIcon: 'cart-outline',
    categoryColor: 'teal',
    categoryIsFallback: false,
    ...opts,
  };
}

describe('monthSpent', () => {
  // spec US3, scenario 1: 150 + 200 RSD, no conversion, no «≈».
  it('sums one currency exactly', () =>
    expect(monthSpent([expense(150, 'food'), expense(200, 'cafe')], RSD, rates)).toEqual({
      totalMinor: 350,
      approx: false,
      partial: false,
    }));

  // scenario 2: RSD and EUR together give one «≈» amount in the base currency.
  it('converts other currencies and marks the total approximate', () =>
    expect(
      monthSpent([expense(150, 'food'), expense(1000, 'cafe', { currency: EUR })], RSD, rates),
    ).toEqual({ totalMinor: 1320, approx: true, partial: false }));

  it('leaves out currencies without a rate', () =>
    expect(
      monthSpent([expense(150, 'food'), expense(500, 'cafe', { currency: GEL })], RSD, rates),
    ).toEqual({ totalMinor: 150, approx: false, partial: true }));

  it('is zero for an empty month', () => expect(monthSpent([], RSD, rates).totalMinor).toBe(0));
});

describe('roundToHundred', () => {
  it('always adds up to 100', () => {
    expect(roundToHundred([1, 1, 1])).toEqual([34, 33, 33]);
    expect(roundToHundred([1, 2, 3, 4, 5, 6, 7]).reduce((a, b) => a + b, 0)).toBe(100);
  });

  it('gives the extra point to the largest remainder', () =>
    expect(roundToHundred([196, 401, 403])).toEqual([20, 40, 40]));

  it('is all zeros when nothing was spent', () => expect(roundToHundred([0, 0])).toEqual([0, 0]));
});

describe('categoryShares', () => {
  it('groups by category, largest first, in the base currency', () => {
    const shares = categoryShares(
      [
        expense(100, 'food'),
        expense(100, 'cafe', { currency: EUR }), // 1 € = 117 RSD
        expense(300, 'food'),
      ],
      RSD,
      rates,
    );
    expect(shares.map((s) => [s.category?.categoryId, s.amountMinor, s.percent])).toEqual([
      ['food', 400, 77],
      ['cafe', 117, 23],
    ]);
  });

  it('shows up to six categories one by one', () => {
    const rows = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => expense(100 - i, id));
    expect(categoryShares(rows, RSD, rates).every((s) => s.category !== null)).toBe(true);
  });

  it('merges everything after the top five into one «Другое», fallback included', () => {
    const rows = [
      expense(700, 'a'),
      expense(600, 'other', { categoryIsFallback: true }),
      expense(500, 'b'),
      expense(400, 'c'),
      expense(300, 'd'),
      expense(200, 'e'),
      expense(100, 'f'),
    ];
    const shares = categoryShares(rows, RSD, rates);
    expect(shares.map((s) => s.category?.categoryId ?? null)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
      null,
    ]);
    expect(shares.at(-1)?.amountMinor).toBe(700);
    expect(shares.reduce((sum, s) => sum + s.percent, 0)).toBe(100);
  });

  it('skips amounts without a rate', () =>
    expect(
      categoryShares([expense(100, 'food'), expense(5, 'cafe', { currency: GEL })], RSD, rates),
    ).toHaveLength(1));
});

describe('groupByDay', () => {
  const today = asIsoDate('2026-11-28');

  it('groups newest-first rows by day with today and yesterday labels', () => {
    const rows = [
      expense(1, 'a', { date: asIsoDate('2026-11-28') }),
      expense(2, 'a', { date: asIsoDate('2026-11-28') }),
      expense(3, 'a', { date: asIsoDate('2026-11-27') }),
      expense(4, 'a', { date: asIsoDate('2026-11-26') }),
    ];
    const sections = groupByDay(rows, today);
    expect(sections.map((s) => [s.label.kind, s.data.length])).toEqual([
      ['today', 2],
      ['yesterday', 1],
      ['date', 1],
    ]);
  });

  it('is empty without expenses', () => expect(groupByDay([], today)).toEqual([]));
});
