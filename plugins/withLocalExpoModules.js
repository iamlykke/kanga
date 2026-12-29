const { withProjectBuildGradle } = require('expo/config-plugins');

// Expo modules ship prebuilt inside node_modules, but Gradle asks the online repositories first and
// counts on their 404. When Maven Central answers 429 instead, the build fails.
const OFFLINE = `
// Expo modules come only from node_modules (plugins/withLocalExpoModules.js)
allprojects {
  repositories.withType(MavenArtifactRepository).configureEach { repo ->
    if (repo.url?.scheme in ['http', 'https']) {
      repo.content {
        excludeGroup('host.exp.exponent')
        excludeGroupByRegex('expo\\\\.modules\\\\..*')
      }
    }
  }
}
`;

module.exports = function withLocalExpoModules(config) {
  return withProjectBuildGradle(config, (c) => {
    if (!c.modResults.contents.includes('withLocalExpoModules.js'))
      c.modResults.contents += OFFLINE;
    return c;
  });
};
