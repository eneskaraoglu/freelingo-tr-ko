// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'coverage/*', 'android/*', 'ios/*'],
  },
  {
    // Jest setup files run with Jest's globals.
    files: ['jest/**/*.js'],
    languageOptions: { globals: { jest: 'readonly' } },
  },
]);
