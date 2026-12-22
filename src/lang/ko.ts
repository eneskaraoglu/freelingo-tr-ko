import { z } from 'zod';

import type { LanguageProfile } from './types';

// One or more Hangul syllables or jamo (no Latin letters, no spaces).
const Hangul = z.string().regex(/^[\u3131-\u318E\uAC00-\uD7A3]+$/, 'expected Hangul');

// Korean word details on an item (plan §1.5). Every field is optional here;
// which fields a verb, numeral or counter needs is a Korean content rule
// (PROGRESS.md Phase 4).
const lexSchema = z.strictObject({
  // Verbs and adjectives: dictionary form (먹다), 해요체 present (먹어요) and
  // past (먹었어요), and the irregular conjugation type, if any.
  dict: z.string().regex(/^[\uAC00-\uD7A3]+다$/, 'expected a dictionary form ending in 다'),
  polite: Hangul,
  past: Hangul,
  irregular: z.enum(['ㄷ', 'ㅂ', 'ㅅ', 'ㅎ', 'ㄹ', '르', '으']),
  // Numerals: native Korean (하나, 둘) or Sino-Korean (일, 이).
  numberSystem: z.enum(['native', 'sino']),
  // Counters (개, 명, 살) and Sino-Korean words with their hanja (三, 學校).
  counter: z.literal(true),
  hanja: z.string().regex(/^[\u4E00-\u9FFF]+$/, 'expected hanja'),
}).partial();

// Korean. Lowercasing has no effect on Hangul; answers are compared as NFC
// text split at spaces, like every language. The Korean answer rules
// (jamo-level typo distance, strict particles 은/는 이/가 을/를 에/에서,
// 띄어쓰기 tolerance) come in PROGRESS.md Phase 4.
export const ko: LanguageProfile = {
  code: 'ko',
  locale: 'ko',
  needsOwnKeyboard: true,
  strictWords: new Set(),
  strictSuffixes: [],
  lexSchema,
};
