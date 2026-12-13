// Metro (the JS bundler). Expo's defaults, plus: never watch or resolve the
// generated native projects. `expo prebuild` puts android/ (with thousands
// of Gradle and C++ build files) inside the project, which made Metro hang
// while loading the app in Expo Go. Only this project's own folders are
// blocked, not android/ folders inside node_modules.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = ['android', 'ios'].map(
  (dir) => new RegExp(`^${escape(path.join(__dirname, dir))}[\\\\/].*`),
);

module.exports = config;
