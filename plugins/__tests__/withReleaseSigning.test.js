/* global describe, it, expect */
const langPair = require('../../langpair.json');
const { addReleaseSigning } = require('../withReleaseSigning');

// The shape of the app/build.gradle that `expo prebuild` generates.
const TEMPLATE = `android {
    signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    buildTypes {
        debug {
            signingConfig signingConfigs.debug
        }
        release {
            signingConfig signingConfigs.debug
            minifyEnabled enableMinifyInReleaseBuilds
        }
    }
}
`;

const PREFIX = langPair.signingPropertyPrefix;

describe('addReleaseSigning', () => {
  const gradle = addReleaseSigning(TEMPLATE, PREFIX);

  it('signs release builds with the release config, debug builds stay on the debug key', () => {
    expect(gradle).toMatch(/release \{\s*signingConfig signingConfigs\.release/);
    expect(gradle).toMatch(/debug \{\s*signingConfig signingConfigs\.debug/);
  });

  it('reads keystore.properties from the repo root first', () => {
    expect(gradle).toContain("rootProject.file('../keystore.properties')");
    for (const key of ['storeFile', 'storePassword', 'keyAlias', 'keyPassword']) {
      expect(gradle).toContain(`keystoreProperties['${key}']`);
    }
  });

  it('otherwise reads the pair-prefixed Gradle properties', () => {
    for (const suffix of ['STORE_FILE', 'STORE_PASSWORD', 'KEY_ALIAS', 'KEY_PASSWORD']) {
      expect(gradle).toContain(`${PREFIX}_${suffix}`);
    }
    expect(gradle.indexOf('keystore.properties')).toBeLessThan(gradle.indexOf(`${PREFIX}_STORE_FILE`));
  });

  it('never uses the tr -> en app key properties', () => {
    expect(PREFIX).not.toBe('FREELINGO_UPLOAD');
    expect(gradle).not.toMatch(/\bFREELINGO_UPLOAD_/);
  });

  it('changes nothing when run twice', () => {
    expect(addReleaseSigning(gradle, PREFIX)).toBe(gradle);
  });
});
