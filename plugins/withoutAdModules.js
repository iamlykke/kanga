const { withAppBuildGradle } = require('expo/config-plugins');

// AppMetrica brings modules that count ad revenue and read the advertising id. Kanga uses neither,
// and RuStore takes them for Google AdMob, which the Finance category doesn't allow. AppMetrica
// looks these modules up by name at start and works without them.
const EXCLUDES = `
// Without ad modules (plugins/withoutAdModules.js)
configurations.configureEach {
  ['admob-v23', 'applovin-v12', 'applovin-v12-auto', 'fyber-v3', 'ironsource-v7', 'ironsource-v9'].each {
    exclude group: 'io.appmetrica.analytics', module: "analytics-ad-revenue-$it"
  }
  exclude group: 'io.appmetrica.analytics', module: 'analytics-identifiers'
  exclude group: 'com.google.android.gms', module: 'play-services-ads-identifier'
}
android.buildTypes.release.proguardFile rootProject.file('../plugins/no-ads.pro')
`;

/** Used only by the RuStore build without ads (app.config.ts). */
module.exports = function withoutAdModules(config) {
  return withAppBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes('withoutAdModules.js')) c.modResults.contents += EXCLUDES;
    return c;
  });
};
