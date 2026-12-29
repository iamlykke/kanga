/** Whether this is the RuStore build: everything open, no Pro (see app.config.ts). */
export const IS_RUSTORE = process.env.EXPO_PUBLIC_STORE === 'rustore';

/**
 * Ads in the RuStore build. Off until there are real ad units: a build with Yandex's demo unit must
 * not be published. EXPO_PUBLIC_ADS=on turns them on, native module included.
 */
export const HAS_ADS = IS_RUSTORE && process.env.EXPO_PUBLIC_ADS === 'on';

/** The RuStore build sends statistics, so it has a policy of its own, in Russian only. */
export const PRIVACY_URL_RUSTORE =
  'https://github.com/iamlykke/kanga/blob/main/docs/privacy-policy-rustore.md';
