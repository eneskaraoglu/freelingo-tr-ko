import { langPair } from '../config/langPair';
import { trStrings } from './tr';

// Interface text in the pair's source language (langpair.json sourceLang).
// A new source language adds its catalog here with the same shape.
const catalogs = { tr: trStrings } as const;

export type Strings = ReturnType<typeof trStrings>;

function catalogFor(sourceLang: string): (pair: typeof langPair) => Strings {
  const catalog = (catalogs as Record<string, (pair: typeof langPair) => Strings>)[sourceLang];
  if (!catalog) throw new Error(`No interface text for the source language "${sourceLang}" in src/i18n`);
  return catalog;
}

export const t: Strings = catalogFor(langPair.sourceLang)(langPair);
