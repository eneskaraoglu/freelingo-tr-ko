import type { CourseFiles } from '../schema';
import { validateCourse, type ContentIssue } from '../validate';
import { validCourse, validSheet } from './fixtures';

type Mutable = CourseFiles & { units: Record<string, any> };

const unit = (c: Mutable) => c.units['u01.json'];
const lesson = (c: Mutable, i: number) => unit(c).lessons[i];
const rulesOf = (issues: ContentIssue[]) => issues.map((i) => i.rule);

function check(change: (c: Mutable) => void) {
  const c = validCourse() as Mutable;
  change(c);
  return validateCourse(c);
}

describe('validateCourse (SPEC §9.4)', () => {
  it('accepts the valid fixture (lesson-size rule only warns)', () => {
    const result = validateCourse(validCourse());
    expect(result.errors).toEqual([]);
    expect(rulesOf(result.warnings)).toContain('lessonSize');
  });

  it('rule 13: names the course languages; each needs a language profile (src/lang)', () => {
    const { errors } = check((c) => {
      c.course.targetLang = 'xx';
    });
    expect(errors).toEqual([expect.objectContaining({ rule: 'language', file: 'course.json' })]);
    expect(rulesOf(check((c) => { c.course.targetLang = 'English'; }).errors)).toEqual(['schema']);
  });

  it('rule 13: rejects a course written for another language pair', () => {
    const files = validCourse();
    expect(validateCourse(files, { pair: { sourceLang: 'tr', targetLang: 'en' } }).errors).toEqual([]);
    const { errors } = validateCourse(files, { pair: { sourceLang: 'tr', targetLang: 'de' } });
    expect(errors).toEqual([expect.objectContaining({ rule: 'language', file: 'course.json' })]);
  });

  it('rule 14: an item may list its inflected forms', () => {
    expect(check((c) => { c.items.items[0]!.forms = ['hellos']; }).errors).toEqual([]);
    expect(rulesOf(check((c) => { c.items.items[0]!.forms = ['']; }).errors)).toEqual(['schema']);
  });

  it('rule 14: checks word details (lex) against the target language profile', () => {
    const german = (lex: unknown) =>
      check((c) => {
        c.course.targetLang = 'de';
        (c.items.items[0] as Record<string, unknown>).lex = lex;
      });
    expect(german({ gender: 'm', plural: 'die Hunde' }).errors).toEqual([]);
    expect(german({ present: { ich: 'spreche', du: 'sprichst', er: 'spricht', wir: 'sprechen', ihr: 'sprecht', sie: 'sprechen' }, aux: 'haben' }).errors).toEqual([]);
    expect(german({ governs: 'akk' }).errors).toEqual([]);
    const wrong = german({ gender: 'x' }).errors;
    expect(wrong).toEqual([expect.objectContaining({ rule: 'lex', file: 'items.json', id: 'item.hello' })]);
    expect(rulesOf(german({ colour: 'red' }).errors)).toEqual(['lex']);
    // A language without word details refuses them.
    expect(rulesOf(check((c) => { (c.items.items[0] as Record<string, unknown>).lex = { gender: 'm' }; }).errors)).toEqual(['lex']);
  });

  it('rule 1: rejects a file that does not match the schema, naming the file', () => {
    const { errors } = check((c) => {
      lesson(c, 0).exercises[0].answerIndex = 'zero';
    });
    expect(errors[0]).toMatchObject({ rule: 'schema', file: 'units/u01.json' });
  });

  it('rule 1: rejects unknown fields', () => {
    const { errors } = check((c) => {
      lesson(c, 0).exercises[0].hint = 'x';
    });
    expect(rulesOf(errors)).toEqual(['schema']);
  });

  it('rule 2: rejects duplicate IDs', () => {
    const { errors } = check((c) => {
      lesson(c, 1).exercises[0].id = 'en-tr.u01.l01.e01';
    });
    expect(errors).toContainEqual(expect.objectContaining({ rule: 'uniqueId', id: 'en-tr.u01.l01.e01' }));
  });

  it('rule 2: rejects IDs without the course or item prefix', () => {
    const { errors } = check((c) => {
      lesson(c, 0).id = 'u01.l01';
    });
    expect(rulesOf(errors)).toContain('idPrefix');
  });

  it('rule 3: rejects references to missing items and sections', () => {
    const { errors } = check((c) => {
      lesson(c, 0).exercises[0].itemIds.push('item.missing');
      unit(c).sectionId = 'en-tr.s9';
    });
    expect(errors).toContainEqual(expect.objectContaining({ rule: 'reference', id: 'en-tr.u01.l01.e01' }));
    expect(errors).toContainEqual(expect.objectContaining({ rule: 'reference', id: 'en-tr.u01' }));
  });

  it('rule 3: rejects a unit file listed in course.json but missing', () => {
    const { errors } = check((c) => {
      c.course.sections[0]!.unitFiles.push('u02.json');
    });
    expect(errors).toContainEqual(expect.objectContaining({ rule: 'reference', file: 'units/u02.json' }));
  });

  it('rule 4: rejects target items that the exercise does not use', () => {
    const { errors } = check((c) => {
      lesson(c, 0).exercises[0].targetItemIds = ['item.yes'];
    });
    expect(rulesOf(errors)).toContain('targetSubset');
  });

  it('rule 5: rejects an item introduced twice or never', () => {
    const twice = check((c) => {
      lesson(c, 1).newItemIds.push('item.hello');
    });
    expect(twice.errors).toContainEqual(expect.objectContaining({ rule: 'introduction', id: 'item.hello' }));

    const never = check((c) => {
      c.items.items.push({ id: 'item.cat', text: 'cat', translations: ['kedi'], cefr: 'preA1' });
    });
    expect(never.errors).toContainEqual(expect.objectContaining({ rule: 'introduction', id: 'item.cat' }));
  });

  it('rule 5: rejects an exercise that uses an item before it is introduced', () => {
    const { errors } = check((c) => {
      lesson(c, 0).exercises[0].itemIds.push('item.please');
    });
    expect(errors).toContainEqual(
      expect.objectContaining({ rule: 'introductionOrder', id: 'en-tr.u01.l01.e01' }),
    );
  });

  it('rule 6: checks exercise-specific limits', () => {
    const cases: [(c: Mutable) => void, string][] = [
      [(c) => (lesson(c, 0).exercises[0].choices = ['merhaba', 'evet']), 'choices'],
      [(c) => (lesson(c, 0).exercises[0].choices = ['merhaba', 'merhaba', 'evet']), 'choices'],
      [(c) => (lesson(c, 0).exercises[0].answerIndex = 3), 'choices'],
      [(c) => lesson(c, 1).exercises[0].pairs.pop(), 'pairs'],
      [(c) => (lesson(c, 1).exercises[1].distractors = ['please', 'no']), 'distractors'],
      [(c) => (lesson(c, 1).exercises[1].distractors = ['no']), 'distractors'],
      [(c) => (lesson(c, 0).exercises[1].answers = ['Yes.', 'yes']), 'answers'],
      [(c) => (lesson(c, 0).exercises[1].answers = []), 'answers'],
    ];
    for (const [change, rule] of cases) {
      const { errors } = check(change);
      expect(rulesOf(errors)).toEqual([rule]);
    }
  });

  it('rule 6: treats contractions as duplicates of their long form', () => {
    const { errors } = check((c) => {
      lesson(c, 0).exercises[1].answers = ['I am fine.', "I'm fine."];
    });
    expect(rulesOf(errors)).toEqual(['answers']);
  });

  it('rule 7: warns, but does not fail, on lesson sizes', () => {
    const { errors, warnings } = validateCourse(validCourse());
    expect(errors).toEqual([]);
    expect(warnings).toContainEqual(expect.objectContaining({ rule: 'lessonSize', id: 'en-tr.u01.l01' }));
  });

  it('rule 8: rejects a source whose dataset is not listed in CONTENT_SOURCES.md', () => {
    const { errors } = check((c) => {
      c.items.items[0]!.source = { dataset: 'Tatoeba', ref: '1234/5678', license: 'CC BY 2.0 FR', authors: ['alice'] };
    });
    expect(rulesOf(errors)).toEqual(['source']);

    const c = validCourse() as Mutable;
    c.items.items[0]!.source = { dataset: 'Tatoeba', ref: '1234/5678', license: 'CC BY 2.0 FR', authors: ['alice', 'bob'] };
    expect(validateCourse(c, { knownDatasets: ['Tatoeba'] }).errors).toEqual([]);
  });

  it('rule 8: a Tatoeba sentence needs its sentence IDs and authors for the credits', () => {
    const c = validCourse() as Mutable;
    c.items.items[0]!.source = { dataset: 'Tatoeba', ref: '123', license: 'CC BY 2.0 FR', authors: ['alice'] };
    c.items.items[1]!.source = { dataset: 'Tatoeba', ref: '1/2', license: 'CC BY 2.0 FR' };
    const { errors } = validateCourse(c, { knownDatasets: ['Tatoeba'] });
    expect(errors.map((e) => [e.rule, e.id])).toEqual([
      ['source', c.items.items[0]!.id],
      ['source', c.items.items[1]!.id],
    ]);
  });

  it('rule 9: rejects order values that are not unique and consecutive', () => {
    const { errors } = check((c) => {
      lesson(c, 1).order = 3;
    });
    expect(errors).toContainEqual(expect.objectContaining({ rule: 'order', id: 'en-tr.u01' }));
  });

  it('rule 10: rejects guidebook Markdown the app cannot show (tables, other heading levels)', () => {
    for (const line of ['| my | benim |', '# Title', '### Small']) {
      const { errors } = check((c) => {
        unit(c).guidebook = `## Fine\n\n- ok\n${line}`;
      });
      expect(errors).toContainEqual(expect.objectContaining({ rule: 'guidebook', id: 'en-tr.u01' }));
    }
    const fine = check((c) => {
      unit(c).guidebook = '## Heading\n\n- **bold** and *italic*\n\nText.';
    });
    expect(fine.errors).toEqual([]);
  });

  it('rule 6: fillBlank has exactly one blank, an answer, and 3–4 different choices that include it', () => {
    const blank = (extra: object) =>
      check((c) => {
        lesson(c, 0).exercises.push({
          id: 'en-tr.u01.l01.f01',
          type: 'fillBlank',
          itemIds: ['item.hello'],
          targetItemIds: ['item.hello'],
          sentence: '___, Ali!',
          answers: ['Hello'],
          ...extra,
        });
      });
    expect(blank({}).errors).toEqual([]);
    expect(blank({ choices: ['Hello', 'Yes', 'No'] }).errors).toEqual([]);
    expect(rulesOf(blank({ sentence: 'Hello, Ali!' }).errors)).toContain('blank');
    expect(rulesOf(blank({ sentence: '___ ___' }).errors)).toContain('blank');
    expect(rulesOf(blank({ choices: ['Yes', 'No', 'Please'] }).errors)).toContain('choices');
    expect(rulesOf(blank({ choices: ['Hello', 'Yes'] }).errors)).toContain('choices');
  });

  it('rule 6: dialogue has lines and 3–4 different choices with a valid answer', () => {
    const dialogue = (extra: object) =>
      check((c) => {
        lesson(c, 0).exercises.push({
          id: 'en-tr.u01.l01.d01',
          type: 'dialogue',
          itemIds: ['item.hello'],
          targetItemIds: ['item.hello'],
          lines: [{ speaker: 'a', text: 'Hello!', translation: 'Merhaba!' }],
          choices: ['Hello!', 'Yes.', 'No.'],
          answerIndex: 0,
          ...extra,
        });
      });
    expect(dialogue({}).errors).toEqual([]);
    expect(rulesOf(dialogue({ lines: [] }).errors)).toContain('dialogue');
    expect(rulesOf(dialogue({ choices: ['Hello!', 'Hello!', 'No.'] }).errors)).toContain('choices');
    expect(rulesOf(dialogue({ answerIndex: 3 }).errors)).toContain('choices');
  });

  it('rule 6: reading has text and 1–4 questions, each with 3–4 different choices and a valid answer', () => {
    const reading = (extra: object) =>
      check((c) => {
        lesson(c, 0).exercises.push({
          id: 'en-tr.u01.l01.r01',
          type: 'reading',
          itemIds: ['item.hello'],
          targetItemIds: ['item.hello'],
          title: 'Hello',
          paragraphs: [{ text: 'Hello, Ali!' }],
          questions: [{ prompt: 'Kim?', choices: ['Ali', 'Ayşe', 'Can'], answerIndex: 0 }],
          ...extra,
        });
      });
    expect(reading({}).errors).toEqual([]);
    expect(rulesOf(reading({ paragraphs: [] }).errors)).toContain('reading');
    expect(rulesOf(reading({ questions: [] }).errors)).toContain('reading');
    expect(rulesOf(reading({ questions: [{ prompt: 'Kim?', choices: ['Ali', 'Ali', 'Can'], answerIndex: 0 }] }).errors)).toContain('choices');
    expect(rulesOf(reading({ questions: [{ prompt: 'Kim?', choices: ['Ali', 'Ayşe', 'Can'], answerIndex: 5 }] }).errors)).toContain('choices');
  });

  it('rule 11: a section review is the last lesson of the last unit of its section', () => {
    const sectionReview = (id: string, order: number) => ({ id, order, kind: 'sectionReview', newItemIds: [] });
    const atEnd = check((c) => {
      unit(c).lessons.push({ ...sectionReview('en-tr.u01.l03', 3), exercises: [{ ...lesson(c, 0).exercises[0], id: 'en-tr.u01.l03.e01' }] });
    });
    expect(atEnd.errors).toEqual([]);

    const inMiddle = check((c) => {
      unit(c).lessons[1].order = 3;
      unit(c).lessons.push({ ...sectionReview('en-tr.u01.l03', 2), exercises: [{ ...lesson(c, 0).exercises[0], id: 'en-tr.u01.l03.e01' }] });
    });
    expect(inMiddle.errors).toContainEqual(expect.objectContaining({ rule: 'sectionReview', id: 'en-tr.u01.l03' }));
  });
});

// Phase 12 K1: reference sheets (SPEC §9.5, rule 12).
describe('validateCourse – sheets (SPEC §9.4 rule 12, §9.5)', () => {
  type WithSheets = Mutable & { sheets: Record<string, any> };
  function checkSheet(change: (c: WithSheets) => void) {
    const c = validCourse() as WithSheets;
    c.course.sheetFiles = ['greetings.json'];
    c.sheets = { 'greetings.json': validSheet() };
    change(c);
    return validateCourse(c);
  }
  const sheet = (c: WithSheets) => c.sheets['greetings.json'];

  it('accepts a valid sheet, and a course without sheets', () => {
    expect(checkSheet(() => {}).errors).toEqual([]);
    expect(validateCourse(validCourse()).errors).toEqual([]);
  });

  it('rule 1: rejects a sheet that does not match the schema, naming the file', () => {
    const { errors } = checkSheet((c) => {
      sheet(c).columns = 'İfade';
    });
    expect(errors[0]).toMatchObject({ rule: 'schema', file: 'sheets/greetings.json' });
  });

  it('rule 2: sheet IDs are unique and carry the course prefix', () => {
    expect(rulesOf(checkSheet((c) => { sheet(c).id = 'en-tr.u01'; }).errors)).toContain('uniqueId');
    expect(rulesOf(checkSheet((c) => { sheet(c).id = 'sheet.greetings'; }).errors)).toContain('idPrefix');
  });

  it('rule 3: related units, row items and listed files must exist', () => {
    expect(rulesOf(checkSheet((c) => { sheet(c).relatedUnitIds = ['en-tr.u99']; }).errors)).toEqual(['reference']);
    expect(rulesOf(checkSheet((c) => { sheet(c).groups[0].rows[0].itemId = 'item.ghost'; }).errors)).toEqual(['reference']);
    expect(rulesOf(checkSheet((c) => { c.course.sheetFiles = ['greetings.json', 'missing.json']; }).errors)).toEqual(['reference']);
  });

  it('rule 9: sheet orders are consecutive', () => {
    const { errors } = checkSheet((c) => {
      c.course.sheetFiles = ['greetings.json', 'other.json'];
      c.sheets['other.json'] = { ...validSheet(), id: 'en-tr.sheet.other', order: 3 };
    });
    expect(rulesOf(errors)).toEqual(['order']);
  });

  it('rule 10: the intro uses only the Markdown the app shows', () => {
    const { errors } = checkSheet((c) => {
      sheet(c).intro = '## Başlık\n\n| a | b |';
    });
    expect(rulesOf(errors)).toEqual(['guidebook']);
  });

  it('rule 12: every row has one cell per column', () => {
    const { errors } = checkSheet((c) => {
      sheet(c).groups[0].rows[1].cells = ['yes', 'evet'];
    });
    expect(errors).toEqual([expect.objectContaining({ rule: 'sheet', file: 'sheets/greetings.json', id: 'en-tr.sheet.greetings' })]);
  });

  it('rule 12: drill columns and blank patterns point at real columns', () => {
    expect(rulesOf(checkSheet((c) => { sheet(c).drill = { kinds: [{ type: 'meaning', promptColumn: 0, answerColumn: 3 }] }; }).errors)).toEqual(['sheet']);
    expect(rulesOf(checkSheet((c) => { sheet(c).drill = { kinds: [{ type: 'blank', pattern: '{0} – {5}', answerColumns: [1] }] }; }).errors)).toEqual(['sheet']);
    // The answer column must appear in the pattern, or there is nothing to blank.
    expect(rulesOf(checkSheet((c) => { sheet(c).drill = { kinds: [{ type: 'blank', pattern: '{0} – {2}', answerColumns: [1] }] }; }).errors)).toEqual(['sheet']);
    expect(checkSheet((c) => { sheet(c).drill = { kinds: [{ type: 'blank', pattern: '{0} – {1}', answerColumns: [1], translationColumn: 2 }] }; }).errors).toEqual([]);
  });

  it('rule 12: a drill needs enough rows (4), and a sentence drill rows with examples', () => {
    expect(rulesOf(checkSheet((c) => { sheet(c).groups[0].rows = sheet(c).groups[0].rows.slice(0, 3); }).errors)).toEqual(['sheet']);
    expect(checkSheet((c) => { sheet(c).drill = { kinds: [{ type: 'sentence' }] }; }).errors).toEqual([]);
    expect(rulesOf(checkSheet((c) => {
      sheet(c).drill = { kinds: [{ type: 'sentence' }] };
      delete sheet(c).groups[0].rows[0].example;
    }).errors)).toEqual(['sheet']);
    // Without a drill the row count is free.
    expect(checkSheet((c) => { delete sheet(c).drill; sheet(c).groups[0].rows = sheet(c).groups[0].rows.slice(0, 2); }).errors).toEqual([]);
  });
});
