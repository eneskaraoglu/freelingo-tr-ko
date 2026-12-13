import type { Exercise } from '../content/schema';
import { editDistance } from './editDistance';
import { normalizeAnswer, type Lang } from './normalize';
import type { GradeOutcome } from './types';

type TypeAnswer = Extract<Exercise, { type: 'typeAnswer' }>;
export type CourseWords = { en: ReadonlySet<string>; tr: ReadonlySet<string> };

// SPEC §6.4 constants.
const MIN_TYPO_WORD_LENGTH = 5;
const MAX_TYPO_WORDS = 2;
const ARTICLES = new Set(['a', 'an', 'the']);
const PRONOUNS = new Set(['he', 'she', 'it']);
const TURKISH_FOLD: Record<string, string> = { ı: 'i', ş: 's', ğ: 'g', ç: 'c', ö: 'o', ü: 'u' };
const TURKISH_LETTERS = /[ışğçöü]/g;

const fold = (s: string) => s.replace(TURKISH_LETTERS, (c) => TURKISH_FOLD[c] ?? c);
const turkishLetterCount = (s: string) => s.match(TURKISH_LETTERS)?.length ?? 0;

// Is `typed` an acceptable typo of `expected`? Learning targets for Turkish
// speakers (articles, he/she/it, final -s) are always strict (§6.4, §2.7).
function isTypo(typed: string, expected: string, lang: Lang, courseWords: CourseWords): boolean {
  if (lang === 'en') {
    if (ARTICLES.has(typed) || ARTICLES.has(expected) || PRONOUNS.has(typed) || PRONOUNS.has(expected)) return false;
    for (const suffix of ['s', 'es']) {
      if (typed === expected + suffix || expected === typed + suffix) return false;
    }
  }
  if ([...expected].length < MIN_TYPO_WORD_LENGTH) return false;
  if (courseWords[lang].has(typed)) return false; // another real word, e.g. horse/house
  return editDistance(typed, expected) <= 1;
}

export function gradeTypeAnswer(
  exercise: TypeAnswer,
  typedText: string,
  options: { courseWords: CourseWords; usedHint: boolean },
): GradeOutcome {
  const lang: Lang = exercise.direction === 'tr-en' ? 'en' : 'tr';
  const base = { usedHint: options.usedHint, correctAnswer: exercise.answers[0] };
  const typed = normalizeAnswer(typedText, lang);
  if (!typed) return { ...base, result: 'wrong' };

  const accepted = exercise.answers.map((original) => ({ original, norm: normalizeAnswer(original, lang) }));
  const comparable = (s: string) => (lang === 'tr' ? fold(s) : s);
  const ascii = (norm: string) => lang === 'tr' && turkishLetterCount(norm) > turkishLetterCount(typed);

  // 1. Exact match. 2. Turkish typed without Turkish letters (§6.4).
  if (accepted.some((a) => a.norm === typed)) return { ...base, result: 'correct' };
  const folded = accepted.find((a) => comparable(a.norm) === comparable(typed));
  if (folded) return { ...base, result: 'correct', asciiFallback: true };

  // 3. Typos: same number of words, compared word by word; fewest typos wins.
  const typedWords = comparable(typed).split(' ');
  let best: { original: string; norm: string; typoWords: string[] } | null = null;
  for (const a of accepted) {
    const expectedWords = a.norm.split(' ');
    if (expectedWords.length !== typedWords.length) continue;
    const typoWords: string[] = [];
    let ok = true;
    expectedWords.forEach((expected, i) => {
      const t = typedWords[i]!;
      if (t === comparable(expected)) return;
      if (isTypo(t, comparable(expected), lang, options.courseWords)) typoWords.push(expected);
      else ok = false;
    });
    if (ok && typoWords.length <= MAX_TYPO_WORDS && (!best || typoWords.length < best.typoWords.length)) {
      best = { ...a, typoWords };
    }
  }
  if (best) {
    return {
      ...base,
      result: 'correctWithTypo',
      fixedAnswer: best.original,
      typoWords: best.typoWords,
      ...(ascii(best.norm) ? { asciiFallback: true } : {}),
    };
  }
  return { ...base, result: 'wrong' };
}
