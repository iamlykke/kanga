import type { CurrencyCode } from './currency';
import { appLocale } from './locale';

/**
 * Money is stored as an integer number of minor units (cents, kopecks) to avoid float drift.
 * The number of minor digits per currency comes from Intl, except where everyday use differs:
 * nobody counts Serbian para, so RSD is whole dinars.
 */
const MINOR_DIGIT_OVERRIDES: Readonly<Partial<Record<string, number>>> = { RSD: 0 };

const digitsCache = new Map<string, number>();

export function minorDigits(currency: CurrencyCode): number {
  const cached = digitsCache.get(currency);
  if (cached !== undefined) return cached;

  const digits =
    MINOR_DIGIT_OVERRIDES[currency] ??
    new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ??
    2;
  digitsCache.set(currency, digits);
  return digits;
}

export function toMinor(amount: number, currency: CurrencyCode): number {
  return Math.round(amount * 10 ** minorDigits(currency));
}

export function fromMinor(amountMinor: number, currency: CurrencyCode): number {
  return amountMinor / 10 ** minorDigits(currency);
}

/** A number as text for an input, with the language's decimal mark: 1.5 → "1,5" / "1.5". */
export function formatDecimalInput(value: number, locale = appLocale()): string {
  const text = String(value);
  return locale.startsWith('ru') ? text.replace('.', ',') : text;
}

/** Minor units as text for an amount field: 9950 EUR → "99,5" or "99.5". Parsing reads either. */
export function formatAmountInput(amountMinor: number, currency: CurrencyCode): string {
  return formatDecimalInput(fromMinor(amountMinor, currency));
}

/**
 * Parses what the user typed into an amount field ("1 200,50", "1200.5") into minor units.
 * Returns null for anything that isn't a non-negative number with at most the currency's
 * number of fraction digits. Uses string math, so no float rounding is involved.
 */
export function parseAmountInput(text: string, currency: CurrencyCode): number | null {
  const normalized = text.replace(/[\s  ]/g, '').replace(',', '.');
  if (!/^\d+(\.\d*)?$/.test(normalized)) return null;

  const digits = minorDigits(currency);
  const [intPart = '0', fracPart = ''] = normalized.split('.');
  if (fracPart.length > digits) return null;

  const minor = Number(intPart) * 10 ** digits + Number(fracPart.padEnd(digits, '0') || '0');
  return Number.isSafeInteger(minor) ? minor : null;
}

const numberCache = new Map<string, Intl.NumberFormat>();
const symbolCache = new Map<string, string>();

/** The bare number in the language's style: «1 200», «12,99». */
function numberFormatter(fractionDigits: number, locale: string): Intl.NumberFormat {
  const key = `${locale}|${fractionDigits}`;
  let f = numberCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    numberCache.set(key, f);
  }
  return f;
}

/** «€», «$», «RSD»: what Intl writes for the currency, without the number. */
function currencySymbol(currency: CurrencyCode, locale: string): string {
  const key = `${locale}|${currency}`;
  let symbol = symbolCache.get(key);
  if (symbol === undefined) {
    symbol =
      new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 })
        .format(0)
        .replace(/[\d\s\u00A0\u202F.,-]/g, '') || currency;
    symbolCache.set(key, symbol);
  }
  return symbol;
}

const NBSP = '\u00A0';

/**
 * The number and the currency, always in that order: «1 200 RSD», «12,99 €», even where the
 * locale (or Android's Intl data) would put the currency first, so a big total never starts
 * with «RSD».
 */
function moneyText(amountMinor: number, currency: CurrencyCode, locale: string) {
  const digits = minorDigits(currency);
  const fractionDigits = amountMinor % 10 ** digits === 0 ? 0 : digits;
  const number = numberFormatter(fractionDigits, locale).format(fromMinor(amountMinor, currency));
  const cut = fractionDigits > 0 ? number.length - fractionDigits - 1 : number.length;
  return {
    whole: number.slice(0, cut),
    fraction: number.slice(cut),
    symbol: currencySymbol(currency, locale),
  };
}

/**
 * Formats minor units for display: "1 200 RSD", "12,99 €", "15 €".
 * Whole amounts drop the ",00" so cards stay calm.
 */
export function formatMoney(
  amountMinor: number,
  currency: CurrencyCode,
  locale = appLocale(),
): string {
  const m = moneyText(amountMinor, currency, locale);
  return `${m.whole}${m.fraction}${NBSP}${m.symbol}`;
}

export interface MoneyPart {
  text: string;
  isCurrency: boolean;
}

/**
 * The formatted amount split into the number and the currency, so the UI can set the currency
 * smaller and muted: «58 350» «RSD», «12,99» «€».
 */
export function formatMoneyParts(
  amountMinor: number,
  currency: CurrencyCode,
  locale = appLocale(),
): MoneyPart[] {
  const m = moneyText(amountMinor, currency, locale);
  return [
    { text: m.whole + m.fraction, isCurrency: false },
    { text: m.symbol, isCurrency: true },
  ];
}

/**
 * The formatted amount split for a hero number, where the cents and the currency are set
 * smaller: «551,58 €» → «551» «,58 €»; «15 651 RSD» → «15 651» « RSD».
 */
export function formatMoneyHero(
  amountMinor: number,
  currency: CurrencyCode,
  locale = appLocale(),
): { main: string; tail: string } {
  const m = moneyText(amountMinor, currency, locale);
  return { main: m.whole, tail: `${m.fraction}${NBSP}${m.symbol}` };
}
