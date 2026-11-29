import { convert, type Rates } from '@/shared/lib/convert';
import type { CurrencyCode } from '@/shared/lib/currency';
import { fromMinor, parseAmountInput } from '@/shared/lib/money';

/** What the transfer form holds: two wallets and the raw text of both amount fields. */
export interface TransferDraft {
  fromWalletId: string;
  toWalletId: string;
  /** «Списать», in the source wallet's currency. */
  fromText: string;
  /** «Зачислить», in the destination's currency; ignored when both currencies match. */
  toText: string;
}

export interface TransferInput {
  fromWalletId: string;
  toWalletId: string;
  fromMinor: number;
  toMinor: number;
}

type AmountError = 'errors.amountRequired' | 'errors.amountInvalid' | 'errors.amountPositive';

export interface TransferErrors {
  from?: AmountError;
  to?: AmountError;
}

export type TransferResult =
  { ok: true; value: TransferInput } | { ok: false; errors: TransferErrors };

function parseAmount(text: string, currency: CurrencyCode): number | AmountError {
  if (text.trim() === '') return 'errors.amountRequired';
  const minor = parseAmountInput(text, currency);
  if (minor === null) return 'errors.amountInvalid';
  if (minor === 0) return 'errors.amountPositive';
  return minor;
}

/**
 * Validates the form. With one currency the credited amount is the debited one; with two, each
 * field is parsed in its own wallet's currency, since a bank or exchange office sets its own rate.
 */
export function parseTransfer(
  draft: TransferDraft,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
): TransferResult {
  const from = parseAmount(draft.fromText, fromCurrency);
  const to = fromCurrency === toCurrency ? from : parseAmount(draft.toText, toCurrency);

  if (typeof from === 'number' && typeof to === 'number') {
    return {
      ok: true,
      value: {
        fromWalletId: draft.fromWalletId,
        toWalletId: draft.toWalletId,
        fromMinor: from,
        toMinor: to,
      },
    };
  }

  const errors: TransferErrors = {};
  if (typeof from !== 'number') errors.from = from;
  if (typeof to !== 'number' && fromCurrency !== toCurrency) errors.to = to;
  return { ok: false, errors };
}

/**
 * The credited amount to prefill from what was typed in «Списать», at the cached rate, as text
 * for the field. Empty when the input isn't a number yet or there is no rate.
 */
export function suggestCreditText(
  fromText: string,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  rates: Rates | null,
): string {
  const fromMinorUnits = parseAmountInput(fromText, fromCurrency);
  if (fromMinorUnits === null || fromMinorUnits === 0) return '';
  const converted = convert(
    { amountMinor: fromMinorUnits, currency: fromCurrency },
    toCurrency,
    rates,
  );
  if (converted === null) return '';
  return String(fromMinor(converted, toCurrency)).replace('.', ',');
}
