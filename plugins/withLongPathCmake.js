// Expo config plugin: points Gradle at CMake 3.31.6 (ninja 1.12) when it is
// installed in the Android SDK. The default CMake 3.22.1 ships ninja 1.10,
// which fails on Windows with "Filename longer than 260 characters" in the
// native build (docs/BUILD.md). Prebuild regenerates android/, so the
// setting is written into android/local.properties on every prebuild.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';

module.exports = function withLongPathCmake(config) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
      const cmake = sdk && path.join(sdk, 'cmake', CMAKE_VERSION);
      if (!cmake || !fs.existsSync(cmake)) return cfg;
      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const lines = (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '')
        .split('\n')
        .filter((line) => line.trim() && !line.startsWith('cmake.dir=') && !line.startsWith('sdk.dir='));
      const slashes = (p) => p.replace(/\\/g, '/');
      lines.push(`sdk.dir=${slashes(sdk)}`, `cmake.dir=${slashes(cmake)}`);
      fs.writeFileSync(file, `${lines.join('\n')}\n`);
      return cfg;
    },
  ]);
};
