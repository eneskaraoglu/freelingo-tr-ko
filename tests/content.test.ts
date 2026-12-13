import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { knownDatasetsFrom, loadCourseFilesFromDisk } from '../scripts/contentFiles';
import { validateCourse } from '../src/core/content/validate';

// Guards the real content in content/ (CI runs this on every push).
describe('content/en-tr', () => {
  const root = join(__dirname, '..');
  const files = loadCourseFilesFromDisk(join(root, 'content', 'en-tr'));
  const knownDatasets = knownDatasetsFrom(readFileSync(join(root, 'docs', 'CONTENT_SOURCES.md'), 'utf8'));

  it('passes every validation rule', () => {
    expect(validateCourse(files, { knownDatasets }).errors).toEqual([]);
  });
});
