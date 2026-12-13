// npx tsx store/check-listing.ts – checks store/listing.md against Google Play's
// length limits (app name 30, short description 80, full description 4000).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const text = readFileSync(join(__dirname, 'listing.md'), 'utf8').replace(/\r\n/g, '\n');
const fence = '```';
const limits = {
  'Uygulama adı': 30,
  'App name': 30,
  'Kısa açıklama': 80,
  'Short description': 80,
  'Tam açıklama': 4000,
  'Full description': 4000,
};

// Play's Metadata policy: no price or promotion words in the app name.
// Whole words only, so the brand name "Freelingo" stays valid.
const nameHeadings = ['Uygulama adı', 'App name'];
const priceWords = ['ücretsiz', 'bedava', 'indirim', 'kampanya', 'free', 'sale', 'discount'];
const priceWord = new RegExp(`(?<![\\p{L}\\p{N}])(${priceWords.join('|')})(?![\\p{L}\\p{N}])`, 'iu');

let failed = false;
for (const [heading, limit] of Object.entries(limits)) {
  const start = text.indexOf(`### ${heading}\n${fence}\n`);
  if (start < 0) throw new Error(`"${heading}" block not found`);
  const bodyStart = start + `### ${heading}\n${fence}\n`.length;
  const body = text.slice(bodyStart, text.indexOf(`\n${fence}`, bodyStart));
  const length = [...body].length;
  if (length > limit) failed = true;
  console.log(`${length <= limit ? 'ok' : 'TOO LONG'}  ${heading}: ${length}/${limit}`);
  // Both lower-casings: Turkish for "ÜCRETSİZ" (İ → i), default for "DISCOUNT" (I → i).
  const found = nameHeadings.includes(heading)
    ? (priceWord.exec(body.toLocaleLowerCase('tr')) ?? priceWord.exec(body.toLowerCase()))
    : null;
  if (found) {
    failed = true;
    console.log(`PRICE WORD  ${heading}: "${found[1]}" is not allowed in the app name`);
  }
}
process.exit(failed ? 1 : 0);
