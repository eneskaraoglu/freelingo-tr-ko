import type { LanguageProfile, PairLanguages } from '../../lang';
import { answerSide } from '../content/direction';
import type { Exercise } from '../content/schema';
import { editDistance } from './editDistance';
import { normalizeAnswer } from './normalize';
import type { GradeOutcome } from './types';

type TypeAnswer = Extract<Exercise, { type: 'typeAnswer' }>;
// Every word the course teaches, per side, normalized (content/courseWords.ts).
export type CourseWords = { source: ReadonlySet<string>; target: ReadonlySet<string> };

// SPEC §6.4 constants.
const MIN_TYPO_WORD_LENGTH = 5;
const MAX_TYPO_WORDS = 2;

const specialLetterCount = (s: string, lang: LanguageProfile) =>
  lang.specialLetters ? (s.match(lang.specialLetters)?.length ?? 0) : 0;

// Is `typed` an acceptable typo of `expected`? The language's learning
// targets (its strict words and endings) never are (§6.4, §2.7).
function isTypo(typed: string, expected: string, lang: LanguageProfile, knownWords: ReadonlySet<string>): boolean {
  if (lang.strictWords.has(typed) || lang.strictWords.has(expected)) return false;
  for (const suffix of lang.strictSuffixes) {
    if (typed === expected + suffix || expected === typed + suffix) return false;
  }
  if ([...expected].length < MIN_TYPO_WORD_LENGTH) return false;
  if (knownWords.has(typed)) return false; // another real word, e.g. horse/house
  return editDistance(typed, expected) <= 1;
}

export function gradeTypeAnswer(
  exercise: TypeAnswer,
  typedText: string,
  options: { courseWords: CourseWords; usedHint: boolean; languages: PairLanguages },
): GradeOutcome {
  const side = answerSide(exercise.direction);
  const lang = options.languages[side];
  const base = { usedHint: options.usedHint, correctAnswer: exercise.answers[0] };
  const typed = normalizeAnswer(typedText, lang);
  if (!typed) return { ...base, result: 'wrong' };

  const accepted = exercise.answers.map((original) => ({ original, norm: normalizeAnswer(original, lang) }));
  const comparable = lang.foldLetters ?? ((s: string) => s);
  const ascii = (norm: string) => specialLetterCount(norm, lang) > specialLetterCount(typed, lang);

  // 1. Exact match. 2. Typed without the language's special letters (§6.4).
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
      if (isTypo(t, comparable(expected), lang, options.courseWords[side])) typoWords.push(expected);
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
