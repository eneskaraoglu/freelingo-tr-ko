import type { LanguageProfile } from './types';

// German. Skeleton: lowercasing only. The German answer rules (ae/oe/ue/ss
// for ä/ö/ü/ß, strict articles and endings, noun capitals) come in
// PROGRESS.md Phase 4.
export const de: LanguageProfile = {
  code: 'de',
  locale: 'de',
  strictWords: new Set(),
  strictSuffixes: [],
};
