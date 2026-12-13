import type { LanguageProfile } from '../../lang';
import { normalizeAnswer } from './normalize';
import type { GradeOutcome } from './types';

// Word tiles for wordBank and listenTap (SPEC §6.2). Tiles are the answer's
// words as written, without surrounding punctuation; apostrophes inside a
// word stay ("I'm").
export function tileWords(answer: string): string[] {
  return answer
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ''))
    .filter(Boolean);
}

// Correct when the built tiles read the same as the canonical answer after
// normalization (§6.3): case and punctuation do not matter, order does.
export function gradeTiles(answer: string, lang: LanguageProfile, built: readonly string[], usedHint: boolean): GradeOutcome {
  const same = normalizeAnswer(built.join(' '), lang) === normalizeAnswer(answer, lang);
  return { result: same ? 'correct' : 'wrong', usedHint, correctAnswer: answer };
}
