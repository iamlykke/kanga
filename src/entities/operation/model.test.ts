import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';
import { asIsoDate } from '@/shared/lib/dates';

import { expenseFormSchema } from './model';

const schema = expenseFormSchema((walletId) =>
  walletId === 'rsd'
    ? asCurrencyCode('RSD')
    : walletId === 'eur'
      ? asCurrencyCode('EUR')
      : undefined,
);

const valid = {
  amount: '150',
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
    expect(messages({ ...valid, walletId: 'eur', amount: '12,99' })).toEqual([]));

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
});
