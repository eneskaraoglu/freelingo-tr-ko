// Expo config plugin: signs Android release builds with the upload key.
// The key and its passwords live outside the repo (docs/BUILD.md). Gradle
// reads them from, in this order:
//   1. keystore.properties in the repo root (gitignored; copy
//      keystore.properties.example): storeFile, keyAlias, storePassword,
//      keyPassword. storeFile is absolute or relative to the repo root.
//   2. ~/.gradle/gradle.properties: <prefix>_STORE_FILE, _KEY_ALIAS,
//      _STORE_PASSWORD, _KEY_PASSWORD, with the prefix from langpair.json
//      (signingPropertyPrefix), so the apps of different language pairs on
//      one machine never pick up each other's key.
// Without either (e.g. on another developer's machine) the release build is
// left unsigned, which Google Play rejects; debug builds are unaffected.
const { withAppBuildGradle } = require('expo/config-plugins');

const langPair = require('../langpair.json');

const MARKER = '// Freelingo release signing (plugins/withReleaseSigning.js)';

function signingBlock(prefix) {
  return `
        ${MARKER}
        release {
            def keystorePropertiesFile = rootProject.file('../keystore.properties')
            if (keystorePropertiesFile.exists()) {
                def keystoreProperties = new Properties()
                keystorePropertiesFile.withInputStream { keystoreProperties.load(it) }
                storeFile rootProject.projectDir.parentFile.toPath().resolve(keystoreProperties['storeFile']).toFile()
                storePassword keystoreProperties['storePassword']
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
            } else if (project.hasProperty('${prefix}_STORE_FILE')) {
                storeFile file(${prefix}_STORE_FILE)
                storePassword ${prefix}_STORE_PASSWORD
                keyAlias ${prefix}_KEY_ALIAS
                keyPassword ${prefix}_KEY_PASSWORD
            }
        }`;
}

// Adds the release signing config to a generated app/build.gradle and points
// release builds at it. Running it again changes nothing.
function addReleaseSigning(gradle, prefix) {
  if (gradle.includes(MARKER)) return gradle;
  // Add a release signing config next to the template's debug one ...
  let out = gradle.replace(/signingConfigs\s*\{/, (m) => `${m}${signingBlock(prefix)}`);
  // ... and use it for release builds instead of the debug key.
  out = out.replace(
    /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
    '$1signingConfig signingConfigs.release',
  );
  return out;
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = addReleaseSigning(cfg.modResults.contents, langPair.signingPropertyPrefix);
    return cfg;
  });
};
module.exports.addReleaseSigning = addReleaseSigning;
