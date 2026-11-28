/**
 * ISO 4217 currency code, branded so an arbitrary string can't be passed where a validated
 * currency is expected. Create values with `isCurrencyCode` or `asCurrencyCode`.
 */
export type CurrencyCode = string & { readonly __brand: 'CurrencyCode' };

// Supported currencies. The settings screen sorts the user's own currencies to the top.
const CODES = [
  'RSD',
  'EUR',
  'USD',
  'RUB',
  'GBP',
  'CHF',
  'BAM',
  'MKD',
  'HUF',
  'RON',
  'BGN',
  'CZK',
  'PLN',
  'SEK',
  'NOK',
  'DKK',
  'TRY',
  'UAH',
  'BYN',
  'KZT',
  'GEL',
  'AMD',
  'AZN',
  'UZS',
  'KGS',
  'TJS',
  'MDL',
  'ILS',
  'AED',
  'CNY',
  'JPY',
  'KRW',
  'INR',
  'THB',
  'VND',
  'IDR',
  'CAD',
  'AUD',
  'NZD',
  'BRL',
  'MXN',
  'ARS',
] as const;

const CODE_SET: ReadonlySet<string> = new Set(CODES);

export function isCurrencyCode(value: string): value is CurrencyCode {
  return CODE_SET.has(value);
}

export function asCurrencyCode(value: string): CurrencyCode {
  if (!isCurrencyCode(value)) {
    throw new Error(`Unsupported currency code: ${value}`);
  }
  return value;
}

export const CURRENCY_CODES: readonly CurrencyCode[] = CODES.map(asCurrencyCode);
