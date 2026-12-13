// Expo config plugin: signs Android release builds with the upload key.
// The key and its passwords live outside the repo (docs/BUILD.md); Gradle
// reads them from the user's ~/.gradle/gradle.properties:
//   FREELINGO_UPLOAD_STORE_FILE, FREELINGO_UPLOAD_KEY_ALIAS,
//   FREELINGO_UPLOAD_STORE_PASSWORD, FREELINGO_UPLOAD_KEY_PASSWORD
// Without them (e.g. on another developer's machine) the release build is
// left unsigned, which Google Play rejects; debug builds are unaffected.
const { withAppBuildGradle } = require('expo/config-plugins');

const SIGNING = `
        release {
            if (project.hasProperty('FREELINGO_UPLOAD_STORE_FILE')) {
                storeFile file(FREELINGO_UPLOAD_STORE_FILE)
                storePassword FREELINGO_UPLOAD_STORE_PASSWORD
                keyAlias FREELINGO_UPLOAD_KEY_ALIAS
                keyPassword FREELINGO_UPLOAD_KEY_PASSWORD
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (!gradle.includes('FREELINGO_UPLOAD_STORE_FILE')) {
      // Add a release signing config next to the template's debug one ...
      gradle = gradle.replace(/signingConfigs\s*\{/, (m) => `${m}${SIGNING}`);
      // ... and use it for release builds instead of the debug key.
      gradle = gradle.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        '$1signingConfig signingConfigs.release',
      );
    }
    cfg.modResults.contents = gradle;
    return cfg;
  });
};
