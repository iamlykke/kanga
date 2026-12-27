import { IS_RUSTORE } from '@/shared/config/store';

import {
  CBR_ENDPOINT,
  isStale,
  parseCbrResponse,
  parseRatesResponse,
  RATES_ENDPOINT,
} from './model';
import { useRates } from './store';

const TIMEOUT_MS = 8000;

let inFlight: Promise<void> | null = null;

/**
 * Refreshes exchange rates at most once a day (contracts/exchange-rates-api.md). Called on start
 * and when the app returns to the foreground. Failures are silent: the last cache stays and the
 * next start or foreground tries again.
 */
export function refreshRatesIfStale(now: Date = new Date()): Promise<void> {
  if (!isStale(useRates.getState().cache, now)) return Promise.resolve();
  inFlight ??= fetchAndStore(now).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function fetchAndStore(now: Date): Promise<void> {
  const { setCache, cache: old } = useRates.getState();
  // RuStore: the Bank of Russia first, it is the surest to open in Russia. The other service adds
  // the currencies it lacks and stands in when it doesn't answer.
  const cbr = IS_RUSTORE ? parseCbrResponse((await fetchText(CBR_ENDPOINT)) ?? '', now) : null;
  if (cbr) setCache({ ...cbr, rates: { ...old?.rates, ...cbr.rates } });
  const world = parseRatesResponse(parseJson(await fetchText(RATES_ENDPOINT)), now);
  if (world) setCache({ ...world, rates: { ...world.rates, ...cbr?.rates } });
}

/** The body, or null when offline, timed out or refused: the cached rates then stay. */
async function fetchText(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(text: string | null): unknown {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}
