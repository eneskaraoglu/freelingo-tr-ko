import { buildCourse } from '../content/buildCourse';
import type { CourseFiles } from '../content/schema';
import { validCourse } from '../content/__tests__/fixtures';
import { validateCourse } from '../content/validate';
import { computePath } from '../path';

// Phase 11 (docs/phase11-course-expansion.md §4): new topic units go in
// before the last unit of a section, so the section review stays last, and a
// learner who is already past that section must not be locked or moved back.

type UnitFile = CourseFiles['units'][string];

// s1: u01 (learn), u02 (learn + section review) · s2: u03.
function releasedCourse(): CourseFiles {
  const files = validCourse();
  const u01 = files.units['u01.json']!;
  const exercise = u01.lessons[0]!.exercises[0]!;
  const unit = (n: string, sectionId: string, order: number, lessons: UnitFile['lessons']): UnitFile => ({
    id: `en-tr.u${n}`,
    sectionId,
    order,
    title: `Ünite ${n}`,
    canDo: 'x',
    guidebook: '',
    lessons,
  });
  const lesson = (id: string, order: number, kind: 'learn' | 'sectionReview' = 'learn') => ({
    id,
    order,
    kind,
    newItemIds: [],
    exercises: [{ ...exercise, id: `${id}.e01` }],
  });
  files.units['u02.json'] = unit('02', 'en-tr.s1', 2, [lesson('en-tr.u02.l01', 1), lesson('en-tr.u02.l02', 2, 'sectionReview')]);
  files.units['u03.json'] = unit('03', 'en-tr.s2', 1, [lesson('en-tr.u03.l01', 1)]);
  files.course.sections[0]!.unitFiles = ['u01.json', 'u02.json'];
  files.course.sections.push({ id: 'en-tr.s2', order: 2, cefr: 'A1', title: 'A1', unitFiles: ['u03.json'] });
  return files;
}

// Inserts u81 before s1's last unit and renumbers that unit (IDs unchanged).
function expandedCourse(): CourseFiles {
  const files = releasedCourse();
  const exercise = files.units['u01.json']!.lessons[0]!.exercises[0]!;
  files.units['u81.json'] = {
    id: 'en-tr.u81',
    sectionId: 'en-tr.s1',
    order: 2,
    title: 'Yeni ünite',
    canDo: 'x',
    guidebook: '',
    lessons: [1, 2].map((n) => ({
      id: `en-tr.u81.l0${n}`,
      order: n,
      kind: 'learn' as const,
      newItemIds: [],
      exercises: [{ ...exercise, id: `en-tr.u81.l0${n}.e01` }],
    })),
  };
  files.units['u02.json']!.order = 3;
  files.course.sections[0]!.unitFiles = ['u01.json', 'u81.json', 'u02.json'];
  return files;
}

const statusOf = (path: ReturnType<typeof computePath>) =>
  new Map(path.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => [l.lesson.id, l.status] as const))));

const pastSection1 = new Set(['en-tr.u01.l01', 'en-tr.u01.l02', 'en-tr.u02.l01', 'en-tr.u02.l02']);

describe('inserting an expansion unit before a section\'s last unit', () => {
  it('keeps the content valid: the section review is still the last lesson of the section', () => {
    const { errors } = validateCourse(expandedCourse());
    expect(errors.filter((e) => e.rule === 'sectionReview')).toEqual([]);
    const course = buildCourse(expandedCourse());
    const s1 = course.units.filter((u) => u.sectionId === 'en-tr.s1').map((u) => u.id);
    expect(s1).toEqual(['en-tr.u01', 'en-tr.u81', 'en-tr.u02']);
  });

  it('would break the rule if the unit went after the section review', () => {
    const files = expandedCourse();
    files.units['u81.json']!.order = 4;
    files.course.sections[0]!.unitFiles = ['u01.json', 'u02.json', 'u81.json'];
    expect(validateCourse(files).errors).toContainEqual(expect.objectContaining({ rule: 'sectionReview' }));
  });

  it('shows the new lessons as open to a learner already past the section, without moving them back', () => {
    const before = computePath(buildCourse(releasedCourse()), { completedLessonIds: pastSection1, startingPoint: 'new' });
    const after = computePath(buildCourse(expandedCourse()), { completedLessonIds: pastSection1, startingPoint: 'new' });

    expect(before.currentLessonId).toBe('en-tr.u03.l01');
    expect(after.currentLessonId).toBe('en-tr.u03.l01');
    const status = statusOf(after);
    expect(status.get('en-tr.u81.l01')).toBe('open');
    expect(status.get('en-tr.u81.l02')).toBe('open');
    for (const id of pastSection1) expect(status.get(id)).toBe('completed');
  });

  it('reaches the new unit in path order for a learner who has not got there yet', () => {
    const path = computePath(buildCourse(expandedCourse()), {
      completedLessonIds: new Set(['en-tr.u01.l01', 'en-tr.u01.l02']),
      startingPoint: 'new',
    });
    expect(path.currentLessonId).toBe('en-tr.u81.l01');
    expect(statusOf(path).get('en-tr.u02.l02')).toBe('locked');
  });
});
