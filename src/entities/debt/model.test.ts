import { describe, expect, it } from '@jest/globals';

import { asCurrencyCode } from '@/shared/lib/currency';

import { debtFormSchema } from './model';
import { debtFieldsFromForm } from './repo';

const base = {
  direction: 'i_owe' as const,
  person: 'Саша',
  amount: '1 200',
  currency: asCurrencyCode('RSD'),
  dueDate: null,
  note: '',
};

describe('debtFormSchema', () => {
  it('accepts «Я должен: Саша, 1 200 RSD» without a due date', () =>
    expect(debtFormSchema.safeParse(base).success).toBe(true));

  it('requires a name and an amount above zero', () => {
    expect(debtFormSchema.safeParse({ ...base, person: ' ' }).success).toBe(false);
    expect(debtFormSchema.safeParse({ ...base, amount: '' }).success).toBe(false);
    expect(debtFormSchema.safeParse({ ...base, amount: '0' }).success).toBe(false);
  });

  it('limits the note to 120 characters', () =>
    expect(debtFormSchema.safeParse({ ...base, note: 'а'.repeat(121) }).success).toBe(false));
});

describe('debtFieldsFromForm', () => {
  it('parses the amount in the chosen currency and drops an empty note', () =>
    expect(
      debtFieldsFromForm({ ...base, amount: '15', currency: asCurrencyCode('EUR'), note: ' ' }),
    ).toMatchObject({ amountMinor: 1500, currency: 'EUR', note: null, person: 'Саша' }));
});
