/**
 * @jest-environment node
 */
import { validCourse } from '../../../src/core/content/__tests__/fixtures';
import { reviewSheet } from '../reviewSheet';

describe('reviewSheet (native-speaker review, docs/content-review-checklist.md)', () => {
  const sheet = reviewSheet(validCourse(), 'u01.json');

  it('lists every new word of the unit with its accepted translations', () => {
    expect(sheet).toContain('| hello | merhaba |');
    expect(sheet).toContain('| please | lütfen |');
  });

  it('names the languages of the course in the word table', () => {
    expect(sheet).toContain('| English | Turkish (all accepted) | Note |');
    const files = validCourse();
    files.course.targetLang = 'ko';
    expect(reviewSheet(files, 'u01.json')).toContain('| Korean | Turkish (all accepted) | Note |');
  });

  it('lists every sentence a learner sees and every answer the app accepts', () => {
    // wordBank, listenTap and typeAnswer sentences with their answers
    expect(sheet).toMatch(/Evet, lütfen\. → Yes, please\./);
    expect(sheet).toMatch(/🔊 No, please\./);
  });

  it('shows a fill-in-the-blank sentence with its accepted words and choices', () => {
    const files = validCourse();
    files.units['u01.json']!.lessons[0]!.exercises.push({
      id: 'en-tr.u01.l01.f01',
      type: 'fillBlank',
      itemIds: ['item.yes'],
      targetItemIds: ['item.yes'],
      sentence: '___, please.',
      translation: 'Evet, lütfen.',
      choices: ['Yes', 'No', 'Hello'],
      answers: ['Yes'],
    });
    expect(reviewSheet(files, 'u01.json')).toContain('___, please. (Evet, lütfen.) → Yes  [choices: Yes, No, Hello]');
  });

  it('includes the guidebook text and a place for the reviewer to sign', () => {
    expect(sheet).toContain('## Rehber');
    expect(sheet).toMatch(/Reviewer:/);
  });

  it('skips multiple-choice and matching drafts, which only repeat the word list', () => {
    expect(sheet).not.toMatch(/selectMeaning|matchPairs/);
  });
});
