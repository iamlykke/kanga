import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate } from '@/shared/lib/dates';

import { expenseAmounts, expenseFormSchema, suggestDebitText } from './model';

const schema = expenseFormSchema((walletId) =>
  walletId === 'rsd'
    ? asCurrencyCode('RSD')
    : walletId === 'eur'
      ? asCurrencyCode('EUR')
      : undefined,
);

const valid = {
  amount: '150',
  currency: asCurrencyCode('RSD'),
  debit: '',
  walletId: 'rsd',
  categoryId: 'food',
  date: asIsoDate('2026-11-29'),
  note: '',
};

const messages = (input: object) => {
  const result = schema.safeParse(input);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe('expenseFormSchema', () => {
  it('accepts a valid expense', () => expect(messages(valid)).toEqual([]));
  it('accepts cents in euros', () =>
    expect(
      messages({ ...valid, walletId: 'eur', currency: asCurrencyCode('EUR'), amount: '12,99' }),
    ).toEqual([]));

  it('needs «Спишется с кошелька» when paid in another currency', () => {
    const foreign = { ...valid, currency: asCurrencyCode('EUR'), amount: '12,50' };
    expect(messages(foreign)).toEqual(['errors.amountRequired']);
    expect(messages({ ...foreign, debit: '1 470' })).toEqual([]);
  });

  it.each([
    ['a zero amount', { amount: '0' }, 'errors.amountPositive'],
    ['an empty amount', { amount: '' }, 'errors.amountRequired'],
    ['cents in dinars', { amount: '10,5' }, 'errors.amountInvalid'],
    ['no category', { categoryId: '' }, 'errors.categoryRequired'],
    ['no wallet', { walletId: '' }, 'errors.walletRequired'],
    ['a long note', { note: 'x'.repeat(81) }, 'errors.noteTooLong'],
  ])('rejects %s', (_, patch, message) =>
    expect(messages({ ...valid, ...patch })).toContain(message),
  );

  it('accepts no category when «Другое» is there to take it', () => {
    const withFallback = expenseFormSchema(() => asCurrencyCode('RSD'), 'other');
    expect(withFallback.safeParse({ ...valid, categoryId: '' }).success).toBe(true);
  });
});

describe('suggestDebitText', () => {
  const rates = { base: asCurrencyCode('EUR'), rates: { EUR: 1, RSD: 117 } };
  const EUR = asCurrencyCode('EUR');
  const RSD = asCurrencyCode('RSD');

  it('converts at the rate without a fee', () =>
    expect(suggestDebitText('12,50', EUR, RSD, 0, rates)).toBe('1463'));
  it('adds the wallet fee', () =>
    expect(suggestDebitText('12,50', EUR, RSD, 100, rates)).toBe('1478'));
  it('is empty without a rate or an amount', () => {
    expect(suggestDebitText('12,50', EUR, RSD, 100, null)).toBe('');
    expect(suggestDebitText('', EUR, RSD, 100, rates)).toBe('');
  });
});

describe('expenseAmounts', () => {
  const RSD = asCurrencyCode('RSD');
  it('keeps no receipt amount in the wallet currency', () =>
    expect(expenseAmounts({ amount: '150', currency: RSD, debit: '' }, RSD)).toEqual({
      amountMinor: 150,
      paid: null,
    }));
  it('debits the wallet and remembers the receipt in another currency', () =>
    expect(
      expenseAmounts({ amount: '12,50', currency: asCurrencyCode('EUR'), debit: '1478' }, RSD),
    ).toEqual({ amountMinor: 1478, paid: { amountMinor: 1250, currency: 'EUR' } }));
});
