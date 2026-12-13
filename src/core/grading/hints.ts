import type { PairLanguages } from '../../lang';
import { promptSide, type Direction } from '../content/direction';
import type { ContentItem } from '../content/schema';
import { normalizeAnswer } from './normalize';

// Free word hints (SPEC §6.6): tap a word of the prompt to see its
// translation from the exercise's own items.

export const promptWords = (prompt: string): string[] => prompt.split(/\s+/).filter(Boolean);

const MIN_STEM = 3;

export function hintFor(
  word: string,
  direction: Direction,
  items: readonly ContentItem[],
  languages: PairLanguages,
): string | null {
  const { source, target } = languages;
  if (promptSide(direction) === 'target') {
    const w = normalizeAnswer(word, target);
    return items.find((i) => normalizeAnswer(i.text, target) === w)?.translations[0] ?? null;
  }
  // Source-language prompt: exact translation first, then a translation the
  // word starts with, since Turkish adds suffixes ("iyiyim" = iyi + -yim).
  const w = normalizeAnswer(word, source);
  const exact = items.find((i) => i.translations.some((tr) => normalizeAnswer(tr, source) === w));
  if (exact) return exact.text;
  const stem = items.find((i) =>
    i.translations.some((tr) => {
      const t = normalizeAnswer(tr, source);
      return t.length >= MIN_STEM && !t.includes(' ') && w.startsWith(t);
    }),
  );
  return stem?.text ?? null;
}
