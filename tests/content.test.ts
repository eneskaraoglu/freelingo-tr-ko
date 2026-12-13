import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { knownDatasetsFrom, loadCourseFilesFromDisk } from '../scripts/contentFiles';
import { langPair } from '../src/config/langPair';
import { validateCourse } from '../src/core/content/validate';

// Guards the real content in content/<pairId> (CI runs this on every push).
describe(`content/${langPair.pairId}`, () => {
  const root = join(__dirname, '..');
  const files = loadCourseFilesFromDisk(join(root, 'content', langPair.pairId));
  const knownDatasets = knownDatasetsFrom(readFileSync(join(root, 'docs', 'CONTENT_SOURCES.md'), 'utf8'));

  it('passes every validation rule, for this app’s language pair', () => {
    expect(validateCourse(files, { knownDatasets, pair: langPair }).errors).toEqual([]);
  });

  it('has no content warnings (lesson sizes, SPEC §9.4)', () => {
    expect(validateCourse(files, { knownDatasets, pair: langPair }).warnings).toEqual([]);
  });
});
