import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { knownDatasetsFrom, loadCourseFilesFromDisk } from '../scripts/contentFiles';
import { langPair } from '../src/config/langPair';
import { buildCourse } from '../src/core/content/buildCourse';
import type { CourseFiles } from '../src/core/content/schema';
import { validateCourse } from '../src/core/content/validate';
import { buildReviewExercises } from '../src/core/review/reviewExercises';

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

  // Every word comes back in reviews and in the jump test, whether or not an
  // authored exercise asks it alone (SPEC §6.8).
  it('gives every word a review exercise the learner can answer', () => {
    const course = buildCourse(files as CourseFiles);
    const all = new Set(course.items.keys());
    const problems: string[] = [];
    for (const item of course.items.values()) {
      for (const [stability, reps] of [[2, 1], [2, 2], [30, 1]] as const) {
        const memory = { itemId: item.id, state: 'review', difficulty: 5, stability, due: '', lastReview: null, reps, lapses: 0 } as const;
        const [ex] = buildReviewExercises(course, [memory], all, { listening: true });
        if (!ex) problems.push(`${item.id}: no exercise`);
        else if (ex.type === 'typeAnswer' && ex.direction === 'toTarget' && course.languages.target.needsOwnKeyboard) {
          problems.push(`${ex.id}: asks to type the target language`);
        } else if (ex.type === 'listenTap' && ex.id.startsWith('review.') && item.pos === 'letter') {
          problems.push(`${ex.id}: asks a letter by ear`);
        } else if (ex.type === 'selectMeaning' && ex.id.startsWith('review.')) {
          const right = ex.direction === 'toSource' ? item.translations : [...course.items.values()].filter((i) => i.translations.includes(ex.prompt)).map((i) => i.text);
          const wrong = ex.choices.filter((_, i) => i !== ex.answerIndex);
          if (wrong.some((c) => right.includes(c))) problems.push(`${ex.id}: two right choices`);
        }
      }
    }
    expect(problems).toEqual([]);
  });
});
