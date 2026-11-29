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

const formatterCache = new Map<string, Intl.NumberFormat>();

function formatter(currency: CurrencyCode, fractionDigits: number, locale: string) {
  const key = `${locale}|${currency}|${fractionDigits}`;
  let f = formatterCache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
    formatterCache.set(key, f);
  }
  return f;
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
  const digits = minorDigits(currency);
  const isWhole = amountMinor % 10 ** digits === 0;
  return formatter(currency, isWhole ? 0 : digits, locale).format(fromMinor(amountMinor, currency));
}

export interface MoneyPart {
  text: string;
  isCurrency: boolean;
}

/**
 * The formatted amount split into the number and the currency, in the locale's order, so the
 * UI can set the currency smaller and muted: «58 350» «RSD», «12,99» «€».
 */
export function formatMoneyParts(
  amountMinor: number,
  currency: CurrencyCode,
  locale = appLocale(),
): MoneyPart[] {
  const digits = minorDigits(currency);
  const isWhole = amountMinor % 10 ** digits === 0;
  const f = formatter(currency, isWhole ? 0 : digits, locale);
  const value = fromMinor(amountMinor, currency);

  // Older engines without formatToParts still get a correct, single-run string.
  if (typeof f.formatToParts !== 'function') return [{ text: f.format(value), isCurrency: false }];

  const parts: MoneyPart[] = [];
  for (const part of f.formatToParts(value)) {
    const isCurrency = part.type === 'currency';
    const last = parts.at(-1);
    if (last && last.isCurrency === isCurrency) last.text += part.value;
    else parts.push({ text: part.value, isCurrency });
  }
  // Drop the separator space next to the currency (trim() covers non-breaking spaces too);
  // the UI spaces the two runs itself.
  return parts.map((p) => ({ ...p, text: p.text.trim() })).filter((p) => p.text !== '');
}
