// npm run validate:content – checks every course in content/ (SPEC §9.4).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { langPair } from '../src/config/langPair';
import { validateCourse } from '../src/core/content/validate';
import { knownDatasetsFrom, loadCourseFilesFromDisk } from './contentFiles';

const root = join(__dirname, '..');
const knownDatasets = knownDatasetsFrom(readFileSync(join(root, 'docs', 'CONTENT_SOURCES.md'), 'utf8'));
const contentDir = join(root, 'content');
let failed = false;

for (const course of readdirSync(contentDir).filter((d) => statSync(join(contentDir, d)).isDirectory())) {
  const { errors, warnings } = validateCourse(loadCourseFilesFromDisk(join(contentDir, course)), { knownDatasets, pair: langPair });
  const line = (kind: string, i: { file: string; id?: string; rule: string; message: string }) =>
    `  ${kind} ${course}/${i.file}${i.id ? ` [${i.id}]` : ''} (${i.rule}): ${i.message}`;

  console.log(`${course}: ${errors.length} error(s), ${warnings.length} warning(s)`);
  warnings.forEach((w) => console.log(line('warning', w)));
  errors.forEach((e) => console.error(line('ERROR  ', e)));
  if (errors.length) failed = true;
}

process.exit(failed ? 1 : 0);
