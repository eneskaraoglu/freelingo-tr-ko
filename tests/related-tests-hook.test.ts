// eslint-disable-next-line @typescript-eslint/no-require-imports
const { shouldRunTests, filePathFromHookInput } = require('../.claude/hooks/related-tests.js') as {
  shouldRunTests: (filePath: string | undefined) => boolean;
  filePathFromHookInput: (raw: string) => string | undefined;
};

describe('related-tests hook', () => {
  describe('shouldRunTests', () => {
    it.each([
      'src/core/srs/schedule.ts',
      'src/features/welcome/WelcomeScreen.tsx',
      'D:\\CODE-BASE\\MOBIL\\codeek-lang\\App.tsx',
      'tests/ci-workflow.test.ts',
      'eslint.config.js',
    ])('runs tests for source file %s', (file) => {
      expect(shouldRunTests(file)).toBe(true);
    });

    it.each([
      'docs/SPEC.md',
      'PROGRESS.md',
      'content/en-tr/units/u01.json',
      'node_modules/expo/index.js',
      'D:\\CODE-BASE\\MOBIL\\codeek-lang\\node_modules\\x\\y.ts',
      '',
      undefined,
    ])('skips %s', (file) => {
      expect(shouldRunTests(file)).toBe(false);
    });
  });

  describe('filePathFromHookInput', () => {
    it('reads tool_input.file_path', () => {
      const raw = JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: 'src/a.ts' } });
      expect(filePathFromHookInput(raw)).toBe('src/a.ts');
    });

    it('returns undefined for invalid JSON or a missing path', () => {
      expect(filePathFromHookInput('not json')).toBeUndefined();
      expect(filePathFromHookInput('{"tool_input":{}}')).toBeUndefined();
    });
  });
});
