// npm run review:export -- <unit, e.g. u01> [more units]
// Writes a review sheet per unit to .generated/review/<unit>.md for the
// native-speaker review (docs/content-review-checklist.md).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { langPair } from '../src/config/langPair';
import type { CourseFiles } from '../src/core/content/schema';
import { loadCourseFilesFromDisk } from './contentFiles';
import { reviewSheet } from './review/reviewSheet';

const units = process.argv.slice(2);
if (units.length === 0) {
  console.error('Usage: npm run review:export -- <unit, e.g. u01> [more units]');
  process.exit(1);
}
const root = join(__dirname, '..');
const files = loadCourseFilesFromDisk(join(root, 'content', langPair.pairId)) as CourseFiles;
const outDir = join(root, '.generated', 'review');
mkdirSync(outDir, { recursive: true });
for (const unit of units) {
  const name = unit.endsWith('.json') ? unit : `${unit}.json`;
  const out = join(outDir, name.replace('.json', '.md'));
  writeFileSync(out, reviewSheet(files, name));
  console.log(`Wrote ${out}`);
}
