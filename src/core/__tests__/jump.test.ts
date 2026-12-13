import { buildCourse, type Course } from '../content/buildCourse';
import { validCourse } from '../content/__tests__/fixtures';
import { JUMP_PASS_ACCURACY, jumpExercises, jumpPassed, planJump } from '../jump';

// Section 1: unit u01 (l01, l02). Section 2: unit u02 (one lesson).
function course(): Course {
  const files = validCourse();
  files.course.sections.push({ id: 'en-tr.s2', order: 2, cefr: 'A1', title: 'Temel 1', unitFiles: ['u02.json'] });
  files.units['u02.json'] = {
    id: 'en-tr.u02',
    sectionId: 'en-tr.s2',
    order: 1,
    title: 'Evim',
    canDo: 'x',
    guidebook: '',
    lessons: [{ id: 'en-tr.u02.l01', order: 1, kind: 'learn', newItemIds: [], exercises: [files.units['u01.json']!.lessons[0]!.exercises[0]!] }],
  };
  return buildCourse(files);
}

describe('jump ahead (SPEC §4.3)', () => {
  it('skips the unfinished lessons of earlier sections and tests their words', () => {
    const plan = planJump(course(), new Set(['en-tr.u01.l01']), 'en-tr.s2');
    expect(plan.skippedLessonIds).toEqual(['en-tr.u01.l02']);
    expect(new Set(plan.itemIds)).toEqual(new Set(['item.no', 'item.please']));
  });

  it('tests every unfinished earlier word for a new learner, at most 12', () => {
    const plan = planJump(course(), new Set(), 'en-tr.s2');
    expect(plan.skippedLessonIds).toEqual(['en-tr.u01.l01', 'en-tr.u01.l02']);
    expect(new Set(plan.itemIds)).toEqual(new Set(['item.hello', 'item.yes', 'item.no', 'item.please']));
    expect(plan.itemIds.length).toBeLessThanOrEqual(12);
  });

  it('builds one exercise per tested word, mixing recognition and typing', () => {
    const c = course();
    const plan = planJump(c, new Set(), 'en-tr.s2');
    const exercises = jumpExercises(c, plan.itemIds);
    expect(exercises).toHaveLength(plan.itemIds.length);
    expect(new Set(exercises.flatMap((e) => e.targetItemIds))).toEqual(new Set(plan.itemIds));
    expect(exercises.some((e) => e.type === 'typeAnswer' || e.type === 'wordBank')).toBe(true);
  });

  it(`passes at ${JUMP_PASS_ACCURACY * 100} % first-try accuracy`, () => {
    expect(jumpPassed(0.8)).toBe(true);
    expect(jumpPassed(0.79)).toBe(false);
  });
});
