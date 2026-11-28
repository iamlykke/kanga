import type { CurrencyCode } from './currency';
import { fromMinor, toMinor } from './money';

export interface Money {
  amountMinor: number;
  currency: CurrencyCode;
}

/** Exchange rates as returned by the rates API: 1 `base` = `rates[code]` units of `code`. */
export interface Rates {
  base: CurrencyCode;
  rates: Readonly<Record<string, number>>;
}

function rateOf(rates: Rates, currency: CurrencyCode): number | undefined {
  if (currency === rates.base) return 1;
  const rate = rates.rates[currency];
  return rate !== undefined && rate > 0 ? rate : undefined;
}

/** Converts money into `to`, rounded to its minor units. Null when a rate is missing. */
export function convert(money: Money, to: CurrencyCode, rates: Rates | null): number | null {
  if (money.currency === to) return money.amountMinor;
  if (!rates) return null;

  const fromRate = rateOf(rates, money.currency);
  const toRate = rateOf(rates, to);
  if (fromRate === undefined || toRate === undefined) return null;

  return toMinor((fromMinor(money.amountMinor, money.currency) / fromRate) * toRate, to);
}

export interface Total {
  totalMinor: number;
  /** Some amounts were converted, so the UI shows "≈". */
  approx: boolean;
  /** Some amounts had no rate and were left out («без учёта других валют»). */
  partial: boolean;
}

/** Sums amounts in different currencies into `base`. */
export function sumInBase(items: readonly Money[], base: CurrencyCode, rates: Rates | null): Total {
  let totalMinor = 0;
  let approx = false;
  let partial = false;

  for (const item of items) {
    const converted = convert(item, base, rates);
    if (converted === null) {
      partial = true;
      continue;
    }
    if (item.currency !== base) approx = true;
    totalMinor += converted;
  }

  return { totalMinor, approx, partial };
}
