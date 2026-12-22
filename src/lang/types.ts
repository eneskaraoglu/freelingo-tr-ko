// What answer checking needs to know about one language (README "Language-pair
// architecture"). Grading code never names a language; it asks the profile of
// the side the answer is in.
import type { z } from 'zod';

export type LanguageProfile = {
  code: string;
  // Locale for lowercasing (Turkish "I" → "ı", German "ẞ" → "ß").
  locale: string;
  // Runs on the lowercased text before punctuation is removed (SPEC §6.3 step 5).
  expandContractions?: (lower: string) => string;
  // Typing without the language's special letters (SPEC §6.4): folds a
  // normalized answer to plain letters, and `specialLetters` finds the
  // letters it changes, so the feedback can show the right spelling.
  foldLetters?: (normalized: string) => string;
  specialLetters?: RegExp;
  // The language is written with a script the learner's keyboard does not
  // have (Hangul): generated exercises let them choose a word, not type it.
  needsOwnKeyboard?: boolean;
  // Learning targets: never accepted as a typo, typed or expected (§6.4).
  strictWords: ReadonlySet<string>;
  // Two words that differ only by one of these endings are never a typo.
  strictSuffixes: readonly string[];
  // The shape of an item's `lex` word details in this language (content
  // rule 14). Without it, items in this language cannot have `lex`.
  lexSchema?: z.ZodType;
};

// The two languages of a course: `source` explains, `target` is taught.
export type PairLanguages = { source: LanguageProfile; target: LanguageProfile };
export type LangSide = keyof PairLanguages;
