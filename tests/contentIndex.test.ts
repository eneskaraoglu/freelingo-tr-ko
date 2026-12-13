import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { renderContentIndex } from '../scripts/contentIndex';
import { langPair } from '../src/config/langPair';

// The app imports its content through a generated file (Metro needs static
// imports). It must match course.json: run `npm run content:index` after
// adding or renaming a unit or sheet file.
describe('src/data/bundledContent.generated.ts', () => {
  it('is up to date with course.json', () => {
    const root = join(__dirname, '..');
    const course = JSON.parse(readFileSync(join(root, 'content', langPair.pairId, 'course.json'), 'utf8'));
    const onDisk = readFileSync(join(root, 'src', 'data', 'bundledContent.generated.ts'), 'utf8');
    expect(onDisk).toBe(renderContentIndex(langPair.pairId, course));
  });
});
