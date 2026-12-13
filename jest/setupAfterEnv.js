// Screens load data asynchronously; with ~50 suites running in parallel the
// default 1 s wait for findBy* queries is too tight and makes runs flaky.
require('@testing-library/react-native').configure({ asyncUtilTimeout: 5000 });
