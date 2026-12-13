// Claude Code PostToolUse hook: after Edit/Write of a source file, run the
// Jest tests related to that file. On failure, exit 2 so the test output is
// fed back to Claude. See .claude/settings.json.
const { spawnSync } = require('node:child_process');

const SOURCE_FILE = /\.(ts|tsx|js|jsx)$/;
const IGNORED_DIR = /(^|[\\/])node_modules[\\/]/;
const MAX_OUTPUT_CHARS = 4000;

function shouldRunTests(filePath) {
  if (!filePath) return false;
  return SOURCE_FILE.test(filePath) && !IGNORED_DIR.test(filePath);
}

function filePathFromHookInput(raw) {
  try {
    const input = JSON.parse(raw);
    return input?.tool_input?.file_path || undefined;
  } catch {
    return undefined;
  }
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => {
    const filePath = filePathFromHookInput(raw);
    if (!shouldRunTests(filePath)) process.exit(0);

    const result = spawnSync(
      'npx',
      ['jest', '--findRelatedTests', filePath, '--passWithNoTests', '--silent'],
      { encoding: 'utf8', shell: process.platform === 'win32' },
    );
    if (result.status === 0) process.exit(0);

    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    process.stderr.write(
      `Related tests failed after editing ${filePath}:\n${output.slice(-MAX_OUTPUT_CHARS)}`,
    );
    process.exit(2);
  });
}

if (require.main === module) main();

module.exports = { shouldRunTests, filePathFromHookInput };
