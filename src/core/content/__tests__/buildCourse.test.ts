import { buildCourse } from '../buildCourse';
import { validCourse, validSheet } from './fixtures';

describe('buildCourse (SPEC §9.1)', () => {
  const course = buildCourse(validCourse());

  it('flattens units, lessons and exercises in path order', () => {
    expect(course.sections.map((s) => s.id)).toEqual(['en-tr.s1']);
    expect(course.units.map((u) => u.id)).toEqual(['en-tr.u01']);
    expect(course.lessons.map((l) => l.id)).toEqual(['en-tr.u01.l01', 'en-tr.u01.l02']);
  });

  it('fills in parent IDs the files leave out', () => {
    expect(course.lessons[1]).toMatchObject({ unitId: 'en-tr.u01', order: 2 });
    expect(course.exercises.get('en-tr.u01.l02.e02')).toMatchObject({ lessonId: 'en-tr.u01.l02' });
  });

  it('keeps exercise IDs on the lesson, in order', () => {
    expect(course.lessons[1]!.exerciseIds).toEqual([
      'en-tr.u01.l02.e01',
      'en-tr.u01.l02.e02',
      'en-tr.u01.l02.e03',
    ]);
  });

  it('indexes items by ID', () => {
    expect(course.items.get('item.please')?.translations).toEqual(['lütfen']);
  });

  it('keeps the content version', () => {
    expect(course.contentVersion).toBe(1);
  });
});

describe('buildCourse – sheets (SPEC §9.5, Phase 12 K1)', () => {
  it('lists the sheets in the order of course.json', () => {
    const files = validCourse();
    files.course.sheetFiles = ['b.json', 'a.json'];
    files.sheets = {
      'a.json': { ...validSheet(), id: 'en-tr.sheet.a', order: 1 },
      'b.json': { ...validSheet(), id: 'en-tr.sheet.b', order: 2 },
    };
    expect(buildCourse(files).sheets.map((s) => s.id)).toEqual(['en-tr.sheet.a', 'en-tr.sheet.b']);
  });

  it('has no sheets when course.json lists none', () => {
    expect(buildCourse(validCourse()).sheets).toEqual([]);
  });
});
