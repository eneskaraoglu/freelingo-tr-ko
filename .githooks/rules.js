// Shared rules for the git hooks in this folder (CLAUDE.md "Git rules").
// Enabled by `npm install` (package.json "prepare": git config core.hooksPath .githooks).

const TYPES = ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert', 'content'];

// type(scope)!: summary
const HEADER = new RegExp(`^(${TYPES.join('|')})(\\([a-z0-9][a-z0-9 ,/._-]*\\))?!?: \\S.*$`);

const ATTRIBUTION = [
  /co-authored-by:.*(claude|anthropic)/i,
  /generated (with|by) .*claude/i,
  /claude\.(ai|com)\/code/i,
  /\u{1F916}/u, // robot emoji
];

// Files that must never be committed (matched against the path, any folder).
const FORBIDDEN_FILES = [
  /(^|\/)keystore\.properties$/,
  /\.jks$/i,
  /\.keystore$/i,
  /\.p12$/i,
  /\.p8$/i,
  /\.pem$/i,
  /(^|\/)google-services\.json$/,
  /(^|\/)GoogleService-Info\.plist$/,
  /(^|\/)local\.properties$/,
  /(^|\/)\.env(\..*)?$/,
];
const ALLOWED_TEMPLATES = /\.example$/;

/** Problems with a commit message; empty when it is fine. */
function checkCommitMessage(message) {
  const lines = message.split(/\r?\n/).filter((line) => !line.startsWith('#'));
  const header = (lines[0] ?? '').trim();
  const problems = [];
  // Merge and revert commits made by git itself keep their default header.
  if (!/^(Merge|Revert) /.test(header) && !HEADER.test(header)) {
    problems.push(`header must follow Conventional Commits: "type(scope): summary" with type in ${TYPES.join('|')}`);
  }
  if (header.length > 100) problems.push('header is longer than 100 characters');
  for (const line of lines) {
    if (ATTRIBUTION.some((re) => re.test(line))) problems.push(`AI attribution is not allowed: "${line.trim()}"`);
  }
  return problems;
}

/** Staged paths that must not be committed. */
function forbiddenFiles(paths) {
  return paths
    .map((p) => p.replace(/\\/g, '/'))
    .filter((p) => !ALLOWED_TEMPLATES.test(p) && FORBIDDEN_FILES.some((re) => re.test(p)));
}

module.exports = { TYPES, checkCommitMessage, forbiddenFiles };
