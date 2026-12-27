import { z } from 'zod';

import type { Rates } from '@/shared/lib/convert';
import { asCurrencyCode } from '@/shared/lib/currency';
import { currencyCodeSchema } from '@/shared/lib/zod';

export const RATES_ENDPOINT = 'https://open.er-api.com/v6/latest/EUR';
/** The Bank of Russia's daily rates: roubles per unit, about 55 currencies. */
export const CBR_ENDPOINT = 'https://www.cbr.ru/scripts/XML_daily.asp';
export const RATES_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** The part of the open.er-api.com response we rely on (contracts/exchange-rates-api.md). */
const ratesResponseSchema = z.object({
  result: z.literal('success'),
  base_code: z.string(),
  rates: z.record(z.string(), z.number().positive()),
});

export const ratesCacheSchema = z.object({
  base: currencyCodeSchema,
  rates: z.record(z.string(), z.number().positive()),
  fetchedAt: z.string(),
});

export type RatesCache = Rates & { fetchedAt: string };

/** Validates a raw API body; returns null for anything unexpected. */
export function parseRatesResponse(body: unknown, now: Date): RatesCache | null {
  const parsed = ratesResponseSchema.safeParse(body);
  if (!parsed.success || parsed.data.base_code !== 'EUR') return null;
  return {
    base: asCurrencyCode('EUR'),
    rates: parsed.data.rates,
    fetchedAt: now.toISOString(),
  };
}

/**
 * Turns the Bank of Russia's XML into the same shape, per euro. The body is windows-1251, read as
 * UTF-8: only the Russian names suffer, and they aren't used. Null for anything unexpected.
 */
export function parseCbrResponse(xml: string, now: Date): RatesCache | null {
  const roubles: Record<string, number> = { RUB: 1 };
  for (const [, valute = ''] of xml.matchAll(/<Valute\b[^>]*>(.*?)<\/Valute>/gs)) {
    const code = /<CharCode>([A-Z]{3})<\/CharCode>/.exec(valute)?.[1];
    const number = (tag: string) =>
      Number(new RegExp(`<${tag}>([\\d,.]+)</${tag}>`).exec(valute)?.[1]?.replace(',', '.'));
    // The price is for `Nominal` units, e.g. 100 dinars.
    const perUnit = number('Value') / number('Nominal');
    if (code && Number.isFinite(perUnit) && perUnit > 0) roubles[code] = perUnit;
  }
  const euro = roubles.EUR;
  if (euro === undefined) return null;
  return {
    base: asCurrencyCode('EUR'),
    rates: Object.fromEntries(Object.entries(roubles).map(([c, rub]) => [c, euro / rub])),
    fetchedAt: now.toISOString(),
  };
}

export function isStale(cache: RatesCache | null, now: Date): boolean {
  if (!cache) return true;
  const age = now.getTime() - new Date(cache.fetchedAt).getTime();
  return !(age >= 0 && age < RATES_MAX_AGE_MS);
}
