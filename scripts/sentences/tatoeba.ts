// Tatoeba sentence pairs (docs/CONTENT_SOURCES.md: CC BY 2.0 FR, attribution
// by sentence ID and author). Pure helpers used by scripts/import-tatoeba.ts.

export type Sentence = { id: number; lang: string; text: string; author: string };
export type Pair = { id: number; en: string; author: string; translations: { id: number; tr: string; author: string }[] };

const LEVELS = ['A1', 'A2', 'B1', 'B2'] as const;
export type Level = (typeof LEVELS)[number];

// npm run tatoeba -- <folder> [level]; A1 when no level is given.
export function tatoebaArgs(argv: readonly string[]): { dir: string | undefined; level: Level } {
  const level = (argv[1] ?? 'A1').toUpperCase() as Level;
  if (!LEVELS.includes(level)) throw new Error(`Level must be A1, A2, B1 or B2, got "${argv[1]}"`);
  return { dir: argv[0], level };
}

// Words a sentence may use (docs/phase11-course-expansion.md §2): CEFR-J
// headwords at or below the level that the course already teaches.
export function vocabularyUpTo(
  level: Level,
  lists: Partial<Record<Level, readonly { headword: string; inCourse: boolean }[]>>,
): Set<string> {
  const vocab = new Set<string>();
  for (const l of LEVELS.slice(0, LEVELS.indexOf(level) + 1)) {
    for (const e of lists[l] ?? []) if (e.inCourse) vocab.add(e.headword.toLowerCase());
  }
  return vocab;
}

// Longer sentences are fine for stronger learners.
export const maxWordsFor = (level: Level): number => ({ A1: 8, A2: 10, B1: 12, B2: 15 })[level];

// A line of a "sentences_detailed" export: id, lang, text, username, added, modified.
export function parseSentence(line: string): Sentence | null {
  const [id, lang, text, author] = line.split('\t');
  const n = Number(id);
  if (!Number.isInteger(n) || !lang || !text) return null;
  return { id: n, lang, text, author: author && author !== '\\N' ? author : '' };
}

const CONTRACTIONS: Record<string, string[]> = {
  "n't": ['not'],
  "'m": ['am'],
  "'re": ['are'],
  "'s": ['is'],
  "'ve": ['have'],
  "'ll": ['will'],
  "'d": ['would'],
};
const SPECIAL: Record<string, string[]> = { "let's": ['let', 'us'], "can't": ['can', 'not'], "won't": ['will', 'not'] };

// Lowercased words with contractions written out ("Don't" → do, not).
export function englishWords(sentence: string): string[] {
  const words = sentence.toLowerCase().replace(/[’]/g, "'").match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];
  return words.flatMap((w) => {
    if (SPECIAL[w]) return SPECIAL[w]!;
    for (const [end, full] of Object.entries(CONTRACTIONS)) {
      if (w.endsWith(end) && w.length > end.length) return [w.slice(0, -end.length), ...full];
    }
    return [w];
  });
}

// A known word, or a regular -s / -es / -ies / -ed / -ing form of one.
export function isKnownWord(word: string, vocab: ReadonlySet<string>): boolean {
  if (!/^[a-z]+$/.test(word)) return false;
  if (vocab.has(word)) return true;
  const stems: string[] = [];
  if (word.endsWith('ies')) stems.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('es')) stems.push(word.slice(0, -2));
  if (word.endsWith('s')) stems.push(word.slice(0, -1));
  if (word.endsWith('ied')) stems.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('ed')) stems.push(word.slice(0, -2), word.slice(0, -1));
  if (word.endsWith('ing')) stems.push(word.slice(0, -3), `${word.slice(0, -3)}e`);
  return stems.some((s) => vocab.has(s));
}

// English sentences of at most `maxWords` words, all known, with every
// linked Turkish translation, in English ID order.
export function selectPairs(input: {
  eng: Iterable<Sentence>;
  tur: Iterable<Sentence>;
  links: Iterable<[number, number]>;
  vocab: ReadonlySet<string>;
  maxWords: number;
}): Pair[] {
  const english = new Map<number, Sentence>();
  for (const s of input.eng) {
    const words = englishWords(s.text);
    if (words.length > 0 && words.length <= input.maxWords && words.every((w) => isKnownWord(w, input.vocab))) {
      english.set(s.id, s);
    }
  }
  const turkish = new Map<number, Sentence>();
  for (const s of input.tur) turkish.set(s.id, s);

  const pairs = new Map<number, Pair>();
  for (const [enId, trId] of input.links) {
    const en = english.get(enId);
    const tr = turkish.get(trId);
    if (!en || !tr) continue;
    const pair = pairs.get(enId) ?? { id: en.id, en: en.text, author: en.author, translations: [] };
    pair.translations.push({ id: tr.id, tr: tr.text, author: tr.author });
    pairs.set(enId, pair);
  }
  return [...pairs.values()].sort((a, b) => a.id - b.id);
}
