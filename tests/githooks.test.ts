import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { checkCommitMessage, forbiddenFiles } = require('../.githooks/rules') as {
  checkCommitMessage: (message: string) => string[];
  forbiddenFiles: (paths: string[]) => string[];
};

const root = join(__dirname, '..');

describe('commit message rules (CLAUDE.md "Git rules")', () => {
  it.each([
    'feat(grading): check Korean answers',
    'fix: keep the streak after a freeze',
    'content(tr-ko): add unit 2',
    'refactor(content)!: rename course fields',
    "Merge branch 'main' into feature",
    'Revert "feat: something"',
  ])('accepts "%s"', (message) => {
    expect(checkCommitMessage(message)).toEqual([]);
  });

  it.each([
    'added stuff',
    'Feat: capitalised type',
    'feature(x): unknown type',
    'fix:missing space',
    'fix: ',
  ])('rejects the header "%s"', (message) => {
    expect(checkCommitMessage(message)).toEqual([expect.stringContaining('Conventional Commits')]);
  });

  it('rejects a header over 100 characters', () => {
    expect(checkCommitMessage(`fix: ${'a'.repeat(100)}`)).toEqual(['header is longer than 100 characters']);
  });

  it.each([
    'Co-Authored-By: Claude Opus <noreply@anthropic.com>',
    'Generated with Claude Code',
    'See https://claude.ai/code',
    '\u{1F916} done',
  ])('rejects AI attribution: %s', (line) => {
    expect(checkCommitMessage(`feat: x\n\n${line}`)).toEqual([expect.stringContaining('AI attribution')]);
  });

  it('ignores comment lines git adds to the message file', () => {
    expect(checkCommitMessage('feat: x\n# Co-Authored-By: Claude')).toEqual([]);
  });
});

describe('files that must never be committed', () => {
  it('blocks keys, secrets and machine-local files in any folder', () => {
    const paths = [
      'keystore.properties',
      'android/app/upload.jks',
      'release.keystore',
      'certs/key.pem',
      'google-services.json',
      'ios/GoogleService-Info.plist',
      'android/local.properties',
      '.env',
      '.env.local',
      'sub\\dir\\.env.production',
    ];
    expect(forbiddenFiles(paths)).toHaveLength(paths.length);
  });

  it('allows the .example templates and ordinary files', () => {
    expect(forbiddenFiles(['keystore.properties.example', '.env.example', 'src/app.ts', 'docs/env.md'])).toEqual([]);
  });
});

describe('hook installation', () => {
  it('enables the hooks on npm install', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
    expect(pkg.scripts.prepare).toBe('node scripts/install-hooks.js');
  });

  it('commits the hooks as executable files', () => {
    const modes = execFileSync('git', ['ls-files', '-s', '.githooks/commit-msg', '.githooks/pre-commit'], { cwd: root, encoding: 'utf8' });
    expect(modes.trim().split('\n').map((line) => line.split(' ')[0])).toEqual(['100755', '100755']);
  });
});
