import { z } from 'zod';

import type { Rates } from '@/shared/lib/convert';
import { asCurrencyCode } from '@/shared/lib/currency';
import { currencyCodeSchema } from '@/shared/lib/zod';

export const RATES_ENDPOINT = 'https://open.er-api.com/v6/latest/EUR';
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

export function isStale(cache: RatesCache | null, now: Date): boolean {
  if (!cache) return true;
  const age = now.getTime() - new Date(cache.fetchedAt).getTime();
  return !(age >= 0 && age < RATES_MAX_AGE_MS);
}
