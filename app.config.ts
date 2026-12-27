import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * One codebase, two stores. EXPO_PUBLIC_STORE picks the build: `play` (the default) is app.json as
 * it is, with Pro; `rustore` is a separate app with usage statistics, everything open and, once turned on, ads. The package ids are
 * permanent once published.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  const store = process.env.EXPO_PUBLIC_STORE ?? 'play';
  if (store === 'play') return base;
  if (store !== 'rustore') throw new Error(`Unknown EXPO_PUBLIC_STORE: ${store}`);
  // Off until there are real ad units (shared/config/store.ts).
  const ads = process.env.EXPO_PUBLIC_ADS === 'on';
  return {
    ...base,
    // The same as in the store listing: RuStore requires the two names to match (rules, 6.4).
    name: 'Канга: учёт расходов',
    scheme: 'kangaru',
    android: {
      ...base.android,
      package: 'com.lykkedev.kanga.ru',
      // AppMetrica asks for the advertising id; the policy promises not to use it without ads.
      blockedPermissions: [
        ...(base.android?.blockedPermissions ?? []),
        ...(ads ? [] : ['com.google.android.gms.permission.AD_ID']),
        // Backups go through the system folder and file pickers, which need no storage access.
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ],
    },
    plugins: [...(base.plugins ?? []), ads ? './plugins/withYandexAds' : './plugins/withoutAdModules'],
  };
};
