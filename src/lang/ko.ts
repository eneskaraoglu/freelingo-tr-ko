import type { LanguageProfile } from './types';

// Korean. Skeleton: answers are compared as NFC text split at spaces, like
// every language. The Korean answer rules (jamo-level typo distance, strict
// particles 은/는 이/가 을/를 에/에서, 띄어쓰기 tolerance) come in PROGRESS.md
// Phase 4.
export const ko: LanguageProfile = {
  code: 'ko',
  locale: 'ko',
  strictWords: new Set(),
  strictSuffixes: [],
};
