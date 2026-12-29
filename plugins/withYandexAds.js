const {
  AndroidConfig,
  withAndroidManifest,
  withProjectBuildGradle,
} = require('expo/config-plugins');

// Since 8.7 the SDK is published only here, not on Maven Central. Limited to Yandex's own groups.
const REPO = `
// Yandex Mobile Ads (plugins/withYandexAds.js)
allprojects {
  repositories {
    maven {
      url = uri("https://ads.maven.yandex.net/")
      content {
        includeGroup("com.yandex.android")
        includeGroupAndSubgroups("com.yandex.ads")
      }
    }
  }
}
`;

/** Native setup for the ad SDK; used only by the RuStore build (app.config.ts). */
module.exports = function withYandexAds(config) {
  config = withProjectBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes('ads.maven.yandex.net')) c.modResults.contents += REPO;
    return c;
  });
  // The app starts the SDK itself, after passing the user's consent (shared/ads/AdBanner.tsx).
  return withAndroidManifest(config, (c) => {
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults),
      'com.yandex.mobile.ads.AUTOMATIC_SDK_INITIALIZATION',
      'false',
    );
    return c;
  });
};
