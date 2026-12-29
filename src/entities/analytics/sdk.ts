type AppMetricaModule = typeof import('@appmetrica/react-native-analytics');

// Checked inline, not through IS_RUSTORE: the bundler then drops the SDK from the Google Play build.
const appMetrica =
  process.env.EXPO_PUBLIC_STORE === 'rustore'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('@appmetrica/react-native-analytics') as AppMetricaModule).default
    : null;

/** Kanga's key in AppMetrica. Not a secret: it ships inside every APK. */
const API_KEY = 'a48a6578-8154-420e-ba7f-1cd13e316e96';

let started = false;

/**
 * Follows the user's answer about usage statistics. The SDK starts only after a yes; a later no
 * stops the sending, and from the next launch the SDK isn't started at all.
 */
export function applyStatsChoice(on: boolean): void {
  if (!appMetrica) return;
  if (started) {
    appMetrica.setDataSendingEnabled(on);
    return;
  }
  if (!on) return;
  started = true;
  // Launches and crashes only, as the question promises.
  appMetrica.activate({
    apiKey: API_KEY,
    statisticsSending: true,
    crashReporting: true,
    locationTracking: false,
    advIdentifiersTracking: false,
    appOpenTrackingEnabled: false,
    revenueAutoTrackingEnabled: false,
  });
}
