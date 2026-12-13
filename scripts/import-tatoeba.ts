// npm run tatoeba -- <folder with the unpacked Tatoeba exports> [A1|A2|B1|B2]
// Needs eng_sentences_detailed.tsv, tur_sentences_detailed.tsv and
// eng-tur_links.tsv (download the .bz2 files from
// https://downloads.tatoeba.org/exports/per_language/ – eng/ and tur/ – and
// unpack them) and .generated/cefrj-<level>.json up to the level (npm run
// wordlist). Writes the English–Turkish pairs whose English uses only words
// the course teaches at or below the level to
// .generated/tatoeba-en-tr-<level>.json, with sentence IDs and authors for the
// CC BY 2.0 FR attribution (docs/CONTENT_SOURCES.md). Not committed.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

import { localDateString } from '../src/core/dates';
import { maxWordsFor, parseSentence, selectPairs, tatoebaArgs, vocabularyUpTo, type Level, type Sentence } from './sentences/tatoeba';

const root = join(__dirname, '..');
const { dir, level } = tatoebaArgs(process.argv.slice(2));
const MAX_WORDS = maxWordsFor(level);
const listFile = (l: Level) => join(root, '.generated', `cefrj-${l.toLowerCase()}.json`);
if (!dir || !existsSync(listFile(level))) {
  console.error('Usage: npm run tatoeba -- <folder with the Tatoeba exports> [A1|A2|B1|B2] (run npm run wordlist for each level first)');
  process.exit(1);
}

async function readLines<T>(file: string, parse: (line: string) => T | null): Promise<T[]> {
  const out: T[] = [];
  for await (const line of createInterface({ input: createReadStream(join(dir!, file), 'utf8'), crlfDelay: Infinity })) {
    const value = parse(line);
    if (value !== null) out.push(value);
  }
  return out;
}

(async () => {
  type Entry = { headword: string; inCourse: boolean };
  const lists: Partial<Record<Level, Entry[]>> = {};
  for (const l of ['A1', 'A2', 'B1', 'B2'] as const) {
    if (existsSync(listFile(l))) lists[l] = (JSON.parse(readFileSync(listFile(l), 'utf8')) as { entries: Entry[] }).entries;
  }
  const vocab = vocabularyUpTo(level, lists);
  const [eng, tur, links] = await Promise.all([
    readLines<Sentence>('eng_sentences_detailed.tsv', parseSentence),
    readLines<Sentence>('tur_sentences_detailed.tsv', parseSentence),
    readLines<[number, number]>('eng-tur_links.tsv', (line) => {
      const [a, b] = line.split('\t').map(Number);
      return Number.isInteger(a) && Number.isInteger(b) ? [a!, b!] : null;
    }),
  ]);

  const pairs = selectPairs({ eng, tur, links, vocab, maxWords: MAX_WORDS });
  const out = join(root, '.generated', `tatoeba-en-tr-${level.toLowerCase()}.json`);
  mkdirSync(join(root, '.generated'), { recursive: true });
  const source = {
    dataset: 'Tatoeba',
    license: 'CC BY 2.0 FR',
    url: 'https://tatoeba.org',
    attribution: 'Sentences from Tatoeba (https://tatoeba.org), CC BY 2.0 FR; authors and sentence IDs per pair.',
    retrieved: localDateString(new Date()),
    filter: `English with at most ${MAX_WORDS} words, all taught by the course and CEFR-J ${level} or below (regular -s/-ed/-ing allowed)`,
  };
  writeFileSync(out, `${JSON.stringify({ source, pairs }, null, 1)}\n`);
  console.log(`${eng.length} English and ${tur.length} Turkish sentences, ${links.length} links → ${pairs.length} ${level} pairs in ${out}`);
})();
