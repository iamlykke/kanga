import { describe, expect, it } from '@jest/globals';
import { asCurrencyCode } from './currency';
import {
  formatMoney,
  formatMoneyParts,
  fromMinor,
  minorDigits,
  parseAmountInput,
  toMinor,
} from './money';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const JPY = asCurrencyCode('JPY');

// Intl uses non-breaking spaces as group separators; compare against plain spaces.
const plain = (s: string) => s.replace(/[  ]/g, ' ');

describe('minorDigits', () => {
  it('uses whole dinars for RSD', () => expect(minorDigits(RSD)).toBe(0));
  it('uses cents for EUR', () => expect(minorDigits(EUR)).toBe(2));
  it('uses no fraction for JPY', () => expect(minorDigits(JPY)).toBe(0));
});

describe('toMinor / fromMinor', () => {
  it('avoids float drift', () => expect(toMinor(0.1 + 0.2, EUR)).toBe(30));
  it('round-trips', () => expect(fromMinor(toMinor(12.99, EUR), EUR)).toBe(12.99));
});

describe('parseAmountInput', () => {
  it.each([
    ['150', RSD, 150],
    ['1 200', RSD, 1200],
    ['12,99', EUR, 1299],
    ['12.5', EUR, 1250],
    ['12,', EUR, 1200],
    ['0', EUR, 0],
  ])('parses %s', (text, currency, expected) => {
    expect(parseAmountInput(text, currency)).toBe(expected);
  });

  it.each([
    ['', EUR],
    ['abc', EUR],
    ['-5', EUR],
    ['1,234', EUR],
    ['10,5', RSD],
    ['1.2.3', EUR],
  ])('rejects %s', (text, currency) => {
    expect(parseAmountInput(text, currency)).toBeNull();
  });
});

describe('formatMoney', () => {
  it('formats dinars without fraction', () =>
    expect(plain(formatMoney(1200, RSD))).toBe('1 200 RSD'));
  it('formats euros with cents', () => expect(plain(formatMoney(1299, EUR))).toBe('12,99 €'));
  it('drops ,00 for whole euros', () => expect(plain(formatMoney(1500, EUR))).toBe('15 €'));
  it('formats negative balances', () => expect(plain(formatMoney(-500, RSD))).toBe('-500 RSD'));
});

describe('formatMoneyParts', () => {
  const runs = (minor: number, currency: Parameters<typeof formatMoneyParts>[1]) =>
    formatMoneyParts(minor, currency).map((p) => [plain(p.text), p.isCurrency]);

  it('splits dinars', () =>
    expect(runs(58350, RSD)).toEqual([
      ['58 350', false],
      ['RSD', true],
    ]));
  it('splits euros', () =>
    expect(runs(1299, EUR)).toEqual([
      ['12,99', false],
      ['€', true],
    ]));
  it('keeps the minus with the number', () =>
    expect(runs(-500, RSD)).toEqual([
      ['-500', false],
      ['RSD', true],
    ]));
});
