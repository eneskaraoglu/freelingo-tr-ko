import type { ContentItem } from '../content/schema';
import { normalizeAnswer } from './normalize';

// Free word hints (SPEC §6.6): tap a word of the prompt to see its
// translation from the exercise's own items.

export const promptWords = (prompt: string): string[] => prompt.split(/\s+/).filter(Boolean);

const MIN_STEM = 3;

export function hintFor(word: string, direction: 'en-tr' | 'tr-en', items: readonly ContentItem[]): string | null {
  if (direction === 'en-tr') {
    const w = normalizeAnswer(word, 'en');
    return items.find((i) => normalizeAnswer(i.text, 'en') === w)?.translations[0] ?? null;
  }
  // Turkish prompt: exact translation first, then a translation the word
  // starts with, since Turkish adds suffixes ("iyiyim" = iyi + -yim).
  const w = normalizeAnswer(word, 'tr');
  const exact = items.find((i) => i.translations.some((tr) => normalizeAnswer(tr, 'tr') === w));
  if (exact) return exact.text;
  const stem = items.find((i) =>
    i.translations.some((tr) => {
      const t = normalizeAnswer(tr, 'tr');
      return t.length >= MIN_STEM && !t.includes(' ') && w.startsWith(t);
    }),
  );
  return stem?.text ?? null;
}
