// npm install runs this ("prepare"): points git at the repository's hooks in
// .githooks/ (commit message and secret-file checks, CLAUDE.md "Git rules").
// Outside a git checkout (e.g. an installed package) it does nothing.
const { execFileSync } = require('node:child_process');

try {
  execFileSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' });
  execFileSync('git', ['config', 'core.hooksPath', '.githooks']);
  console.log('Git hooks enabled (.githooks).');
} catch {
  console.log('Not a git checkout: git hooks not enabled.');
}
