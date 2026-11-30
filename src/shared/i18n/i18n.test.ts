import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';

import { asIsoDate } from '@/shared/lib/dates';

import { asCurrencyCode, CURRENCY_CODES } from '@/shared/lib/currency';
import { formatAmountInput, formatMoney } from '@/shared/lib/money';

import { applyLanguage, currencyName, formatDayMonth, i18n, monthPrepositional } from './index';

describe('i18n', () => {
  it('formats day and month in the genitive', () =>
    expect(formatDayMonth(asIsoDate('2026-11-28'))).toBe('28 ноября'));

  it('gives the prepositional month', () =>
    expect(monthPrepositional(asIsoDate('2026-03-05'))).toBe('марте'));

  it.each([
    [1, '1 платёж'],
    [2, '2 платежа'],
    [5, '5 платежей'],
    [21, '21 платёж'],
  ])('pluralizes %i', (count, expected) =>
    expect(i18n.t('plural.payments', { count })).toBe(expected),
  );

  it.each(CURRENCY_CODES)('has a Russian name for %s', (code) => {
    const name = currencyName(code);
    expect(name).not.toBe(`currency.${code}`);
    expect(name.length).toBeGreaterThan(2);
  });
});

describe('English', () => {
  beforeAll(() => applyLanguage('en'));
  afterAll(() => applyLanguage('ru'));

  it('formats day and month', () =>
    expect(formatDayMonth(asIsoDate('2026-11-28'))).toBe('28 November'));

  it('reads «Spent in November»', () =>
    expect(i18n.t('home.spentIn', { month: monthPrepositional(asIsoDate('2026-11-05')) })).toBe(
      'Spent in November',
    ));

  it.each([
    [1, '1 payment'],
    [2, '2 payments'],
    [21, '21 payments'],
  ])('pluralizes %i', (count, expected) =>
    expect(i18n.t('plural.payments', { count })).toBe(expected),
  );

  it.each(CURRENCY_CODES)('has an English name for %s', (code) => {
    const name = currencyName(code);
    expect(name).not.toBe(`currency.${code}`);
    expect(name).toMatch(/^[A-Z]/);
  });

  it('formats money with English separators', () =>
    // The currency always follows the number, in English too.
    expect(formatMoney(124000, asCurrencyCode('EUR'))).toBe('1,240\u00A0€'));

  it('uses a decimal point in prefilled amounts', () =>
    expect(formatAmountInput(9950, asCurrencyCode('EUR'))).toBe('99.5'));
});
