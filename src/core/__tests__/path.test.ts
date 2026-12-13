import { buildCourse } from '../content/buildCourse';
import { validCourse } from '../content/__tests__/fixtures';
import { computePath, currentPosition, defaultOpenSection, learnedWordsInUnit } from '../path';
import type { ItemMemory } from '../types';

// Fixture: section s1 → unit u01 → lessons l01, l02. Tests add a second
// section where needed.
const L1 = 'en-tr.u01.l01';
const L2 = 'en-tr.u01.l02';

function twoSectionCourse() {
  const files = validCourse();
  files.course.sections.push({ id: 'en-tr.s2', order: 2, cefr: 'A1', title: 'A1', unitFiles: ['u02.json'] });
  files.units['u02.json'] = {
    id: 'en-tr.u02',
    sectionId: 'en-tr.s2',
    order: 1,
    title: 'Ünite 2',
    canDo: 'x',
    guidebook: '',
    lessons: [
      {
        id: 'en-tr.u02.l01',
        order: 1,
        kind: 'learn',
        newItemIds: [],
        exercises: [files.units['u01.json']!.lessons[0]!.exercises[0]!],
      },
    ],
  };
  return buildCourse(files);
}

const statuses = (path: ReturnType<typeof computePath>) =>
  path.sections.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => [l.lesson.id, l.status])));

describe('computePath (SPEC §4.3)', () => {
  const course = buildCourse(validCourse());

  it('opens only the first lesson for a new learner', () => {
    const path = computePath(course, { completedLessonIds: new Set(), startingPoint: 'new' });
    expect(statuses(path)).toEqual([
      [L1, 'current'],
      [L2, 'locked'],
    ]);
    expect(path.currentLessonId).toBe(L1);
  });

  it('opens the next lesson when the previous one is completed', () => {
    const path = computePath(course, { completedLessonIds: new Set([L1]), startingPoint: 'new' });
    expect(statuses(path)).toEqual([
      [L1, 'completed'],
      [L2, 'current'],
    ]);
  });

  it('has no current lesson when everything is completed', () => {
    const path = computePath(course, { completedLessonIds: new Set([L1, L2]), startingPoint: 'new' });
    expect(path.currentLessonId).toBeNull();
    expect(path.sections[0]!.units[0]!.status).toBe('completed');
  });

  it('counts completed units per section', () => {
    const none = computePath(course, { completedLessonIds: new Set([L1]), startingPoint: 'new' });
    expect(none.sections[0]).toMatchObject({ completedUnits: 0, totalUnits: 1 });
    const all = computePath(course, { completedLessonIds: new Set([L1, L2]), startingPoint: 'new' });
    expect(all.sections[0]).toMatchObject({ completedUnits: 1, totalUnits: 1 });
  });

  it('"basics" starts at section 2 and leaves section 1 open for replay', () => {
    const path = computePath(twoSectionCourse(), { completedLessonIds: new Set(), startingPoint: 'basics' });
    expect(statuses(path)).toEqual([
      [L1, 'open'],
      [L2, 'open'],
      ['en-tr.u02.l01', 'current'],
    ]);
  });

  it('"new" keeps section 2 locked until section 1 is done', () => {
    const path = computePath(twoSectionCourse(), { completedLessonIds: new Set([L1]), startingPoint: 'new' });
    expect(statuses(path)).toEqual([
      [L1, 'completed'],
      [L2, 'current'],
      ['en-tr.u02.l01', 'locked'],
    ]);
  });

  it('marks lessons as playable unless locked', () => {
    const path = computePath(course, { completedLessonIds: new Set([L1]), startingPoint: 'new' });
    expect(path.sections[0]!.units[0]!.lessons.map((l) => l.playable)).toEqual([true, true]);
    const fresh = computePath(course, { completedLessonIds: new Set(), startingPoint: 'new' });
    expect(fresh.sections[0]!.units[0]!.lessons.map((l) => l.playable)).toEqual([true, false]);
  });
});

describe('learnedWordsInUnit (SPEC §4.4)', () => {
  it('counts the unit items whose memory is in the review state', () => {
    const course = buildCourse(validCourse());
    const memory = (itemId: string, state: ItemMemory['state']): ItemMemory => ({
      itemId,
      state,
      difficulty: 5,
      stability: 3,
      due: '2026-10-20T00:00:00.000Z',
      lastReview: '2026-10-18T00:00:00.000Z',
      reps: 1,
      lapses: 0,
    });
    const memories = new Map([
      ['item.hello', memory('item.hello', 'review')],
      ['item.yes', memory('item.yes', 'relearning')],
      ['item.no', memory('item.no', 'review')],
    ]);
    expect(learnedWordsInUnit(course, 'en-tr.u01', memories)).toEqual({ learned: 2, total: 4 });
  });
});

describe('computePath after an update adds lessons behind the learner (SPEC §4.3)', () => {
  // Two sections; unit 2 gets a second lesson so there is something after.
  function course() {
    const base = twoSectionCourse();
    const second = { ...base.lessons.find((l) => l.id === 'en-tr.u02.l01')!, id: 'en-tr.u02.l02', order: 2 };
    return { ...base, lessons: [...base.lessons, second] };
  }

  it('makes a new lesson behind the furthest completed one open, and keeps going after it', () => {
    // The learner finished L1 and unit 2's first lesson before L2 existed.
    const path = computePath(course(), { completedLessonIds: new Set([L1, 'en-tr.u02.l01']), startingPoint: 'new' });
    expect(statuses(path)).toEqual([
      [L1, 'completed'],
      [L2, 'open'],
      ['en-tr.u02.l01', 'completed'],
      ['en-tr.u02.l02', 'current'],
    ]);
    expect(path.currentLessonId).toBe('en-tr.u02.l02');
  });

  it('still plays in order when nothing was skipped', () => {
    const path = computePath(course(), { completedLessonIds: new Set([L1]), startingPoint: 'new' });
    expect(statuses(path)).toEqual([
      [L1, 'completed'],
      [L2, 'current'],
      ['en-tr.u02.l01', 'locked'],
      ['en-tr.u02.l02', 'locked'],
    ]);
  });

  it('offers the first new lesson behind the learner once nothing is left ahead', () => {
    const done = new Set([L1, 'en-tr.u02.l01', 'en-tr.u02.l02']);
    const path = computePath(course(), { completedLessonIds: done, startingPoint: 'new' });
    expect(statuses(path)).toEqual([
      [L1, 'completed'],
      [L2, 'current'],
      ['en-tr.u02.l01', 'completed'],
      ['en-tr.u02.l02', 'completed'],
    ]);
    expect(path.currentLessonId).toBe(L2);
  });
});

describe('defaultOpenSection (path folding)', () => {
  it('opens the section of the current lesson', () => {
    const path = computePath(twoSectionCourse(), { completedLessonIds: new Set([L1, L2]), startingPoint: 'new' });
    expect(defaultOpenSection(path)).toBe('en-tr.s2');
  });

  it('opens the last section when everything is done', () => {
    const done = new Set([L1, L2, 'en-tr.u02.l01']);
    expect(defaultOpenSection(computePath(twoSectionCourse(), { completedLessonIds: done, startingPoint: 'new' }))).toBe('en-tr.s2');
  });

  it('opens the first section for a new learner', () => {
    expect(defaultOpenSection(computePath(twoSectionCourse(), { completedLessonIds: new Set(), startingPoint: 'new' }))).toBe('en-tr.s1');
  });
});

describe('currentPosition (SPEC §8.3 "Devam et" card)', () => {
  it('names the section, unit and lesson of the current lesson', () => {
    const course = twoSectionCourse();
    const path = computePath(course, { completedLessonIds: new Set([L1, L2]), startingPoint: 'new' });
    const position = currentPosition(path);
    expect(position?.section.section.id).toBe('en-tr.s2');
    expect(position?.unit.unit.title).toBe('Ünite 2');
    expect(position?.lesson.lesson.id).toBe('en-tr.u02.l01');
  });

  it('is null when everything is completed', () => {
    const course = buildCourse(validCourse());
    const path = computePath(course, { completedLessonIds: new Set([L1, L2]), startingPoint: 'new' });
    expect(currentPosition(path)).toBeNull();
  });
});
