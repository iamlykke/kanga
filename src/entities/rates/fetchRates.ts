import { isStale, parseRatesResponse, RATES_ENDPOINT } from './model';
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
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(RATES_ENDPOINT, { signal: controller.signal });
    if (!response.ok) return;
    const cache = parseRatesResponse(await response.json(), now);
    if (cache) useRates.getState().setCache(cache);
  } catch {
    // Offline or timed out: keep the existing cache.
  } finally {
    clearTimeout(timer);
  }
}
