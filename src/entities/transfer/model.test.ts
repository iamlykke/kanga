import { describe, expect, it } from '@jest/globals';

import type { Rates } from '@/shared/lib/convert';
import { asCurrencyCode } from '@/shared/lib/currency';

import { parseTransfer, suggestCreditText, type TransferDraft } from './model';

const RSD = asCurrencyCode('RSD');
const EUR = asCurrencyCode('EUR');
const rates: Rates = { base: EUR, rates: { EUR: 1, RSD: 117 } };

const draft = (fromText: string, toText = ''): TransferDraft => ({
  fromWalletId: 'a',
  toWalletId: 'b',
  fromText,
  toText,
});

describe('parseTransfer', () => {
  it('credits exactly the debited amount within one currency, ignoring the second field', () =>
    expect(parseTransfer(draft('1 200', 'junk'), RSD, RSD)).toEqual({
      ok: true,
      value: { fromWalletId: 'a', toWalletId: 'b', fromMinor: 1200, toMinor: 1200 },
    }));

  it('parses each amount in its own currency across currencies', () =>
    expect(parseTransfer(draft('11 700', '99,5'), RSD, EUR)).toEqual({
      ok: true,
      value: { fromWalletId: 'a', toWalletId: 'b', fromMinor: 11700, toMinor: 9950 },
    }));

  it('reports both fields when both are wrong', () =>
    expect(parseTransfer(draft('', '0'), RSD, EUR)).toEqual({
      ok: false,
      errors: { from: 'errors.amountRequired', to: 'errors.amountPositive' },
    }));

  it('reports only «Списать» within one currency', () =>
    expect(parseTransfer(draft('abc'), EUR, EUR)).toEqual({
      ok: false,
      errors: { from: 'errors.amountInvalid' },
    }));
});

describe('suggestCreditText', () => {
  it('converts the typed amount at the cached rate', () =>
    expect(suggestCreditText('11 700', RSD, EUR, rates)).toBe('100'));

  it('converts the other way too', () =>
    expect(suggestCreditText('50', EUR, RSD, rates)).toBe('5850'));

  it('uses a decimal comma for fractions', () =>
    expect(suggestCreditText('100', RSD, EUR, rates)).toBe('0,85'));

  it('is empty without a rate or a number', () => {
    expect(suggestCreditText('100', RSD, EUR, null)).toBe('');
    expect(suggestCreditText('', RSD, EUR, rates)).toBe('');
    expect(suggestCreditText('0', RSD, EUR, rates)).toBe('');
  });
});
