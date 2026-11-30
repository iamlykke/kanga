import { describe, expect, it } from '@jest/globals';

import { monthDelta } from '@/entities/operation/aggregate';

import { asCurrencyCode } from './currency';
import { asIsoDate, sameDayLastMonth } from './dates';
import { formatMoneyHero } from './money';

const EUR = asCurrencyCode('EUR');
const RSD = asCurrencyCode('RSD');
const plain = (s: string) => s.replace(/[\u00A0\u202F]/g, ' ');

describe('formatMoneyHero', () => {
  it('splits off the cents and a trailing currency', () => {
    const { main, tail } = formatMoneyHero(55158, EUR, 'ru');
    expect(plain(main)).toBe('551');
    expect(plain(tail)).toBe(',58 €');
  });
  it('puts the currency after the number in English too', () => {
    expect(formatMoneyHero(55158, EUR, 'en')).toEqual({ main: '551', tail: '.58\u00A0€' });
  });
  it('moves a trailing currency of a whole amount to the tail', () => {
    const { main, tail } = formatMoneyHero(15651, RSD, 'ru');
    expect(plain(main)).toBe('15 651');
    expect(plain(tail)).toBe(' RSD');
  });
});

describe('sameDayLastMonth', () => {
  it('steps back one month', () =>
    expect(sameDayLastMonth(asIsoDate('2026-11-28'))).toBe('2026-10-28'));
  it('clamps to the shorter month', () =>
    expect(sameDayLastMonth(asIsoDate('2026-03-31'))).toBe('2026-02-28'));
  it('crosses the year', () =>
    expect(sameDayLastMonth(asIsoDate('2026-01-15'))).toBe('2025-12-15'));
});

describe('monthDelta', () => {
  it('is negative when spending fell', () => expect(monthDelta(88, 100)).toBe(-12));
  it('is null with nothing to compare', () => expect(monthDelta(50, 0)).toBeNull());
});
