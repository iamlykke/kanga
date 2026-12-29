// Checked inline, not through HAS_ADS: the bundler then drops the SDK from builds without ads.
export const adsSdk =
  process.env.EXPO_PUBLIC_STORE === 'rustore' && process.env.EXPO_PUBLIC_ADS === 'on'
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports
      (require('yandex-mobile-ads') as typeof import('yandex-mobile-ads'))
    : null;

let started = false;

/**
 * Hands the user's answer to the ad network, then starts the SDK if it isn't running. Call only
 * once there is an answer: the SDK must send nothing before it. It keeps the answer in memory
 * only, so it is passed again on every launch.
 */
export function applyAdChoice(byInterest: boolean): void {
  if (!adsSdk) return;
  adsSdk.MobileAds.setUserConsent(byInterest);
  if (started) return;
  started = true;
  void adsSdk.MobileAds.initialize();
}
