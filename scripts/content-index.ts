// npm run content:index [-- --check]
// Writes src/data/bundledContent.generated.ts from content/<pairId>/course.json
// (pairId from langpair.json). With --check it only reports whether the file
// is up to date and exits with 1 if not.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { langPair } from '../src/config/langPair';
import { renderContentIndex } from './contentIndex';

const root = join(__dirname, '..');
const course = JSON.parse(readFileSync(join(root, 'content', langPair.pairId, 'course.json'), 'utf8'));
const out = join(root, 'src', 'data', 'bundledContent.generated.ts');
const text = renderContentIndex(langPair.pairId, course);
const current = (() => {
  try {
    return readFileSync(out, 'utf8');
  } catch {
    return null;
  }
})();

if (process.argv.includes('--check')) {
  if (current !== text) {
    console.error('src/data/bundledContent.generated.ts is out of date: run npm run content:index');
    process.exit(1);
  }
  console.log('Content index is up to date.');
} else if (current === text) {
  console.log('Content index is already up to date.');
} else {
  writeFileSync(out, text);
  console.log(`Wrote src/data/bundledContent.generated.ts for content/${langPair.pairId}.`);
}
