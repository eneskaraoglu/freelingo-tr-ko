import { buildCourse } from '../buildCourse';
import { sentenceCredits } from '../credits';
import { validCourse } from './fixtures';

describe('sentenceCredits (CONTENT_SOURCES.md, Tatoeba)', () => {
  it('is empty when no content comes from an external dataset', () => {
    expect(sentenceCredits(buildCourse(validCourse()))).toEqual([]);
  });

  it('lists each sourced sentence once, grouped by dataset, with its authors', () => {
    const files = validCourse();
    const source = { dataset: 'Tatoeba', ref: '1234/5678', license: 'CC BY 2.0 FR', authors: ['alice', 'bob'] };
    const exercises = files.units['u01.json']!.lessons[0]!.exercises;
    exercises[0] = { ...exercises[0]!, source };
    exercises[1] = { ...exercises[1]!, source };
    files.items.items[0] = { ...files.items.items[0]!, source: { ...source, ref: '11/22', authors: ['carol'] } };

    expect(sentenceCredits(buildCourse(files))).toEqual([
      {
        dataset: 'Tatoeba',
        license: 'CC BY 2.0 FR',
        url: 'https://tatoeba.org',
        licenseUrl: 'https://creativecommons.org/licenses/by/2.0/fr/',
        sentences: [
          { ref: '11/22', authors: ['carol'] },
          { ref: '1234/5678', authors: ['alice', 'bob'] },
        ],
      },
    ]);
  });
});
