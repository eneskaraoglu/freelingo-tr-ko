import type { Course, CourseLesson, CourseSection, CourseUnit } from './content/buildCourse';
import type { ItemMemory, StartingPoint } from './types';

// Lesson unlocking on the learning path (SPEC §4.3).
//  completed – finished at least once
//  current   – the next lesson to do
//  open      – playable but not on the way forward: skipped by "basics", or
//              added by an update behind the furthest lesson already done
//  locked    – not reachable yet
export type LessonStatus = 'completed' | 'current' | 'open' | 'locked';

export type PathLesson = { lesson: CourseLesson; status: LessonStatus; playable: boolean };
export type PathUnit = { unit: CourseUnit; status: 'completed' | 'inProgress' | 'locked'; lessons: PathLesson[] };
export type PathSection = { section: CourseSection; units: PathUnit[]; completedUnits: number; totalUnits: number };
export type LearningPath = { sections: PathSection[]; currentLessonId: string | null };

export function computePath(
  course: Course,
  progress: { completedLessonIds: ReadonlySet<string>; startingPoint: StartingPoint },
): LearningPath {
  const done = progress.completedLessonIds;
  // "basics" starts the main track at the second section, if there is one.
  const startSectionIndex = progress.startingPoint === 'basics' && course.sections.length > 1 ? 1 : 0;
  const unitsOf = (section: CourseSection) => course.units.filter((u) => u.sectionId === section.id);
  const lessonsOf = (unit: CourseUnit) => course.lessons.filter((l) => l.unitId === unit.id);

  // The main track in path order. A lesson an update added behind the
  // furthest completed one must not lock what the learner already reached:
  // the way forward starts after that lesson (and falls back to the lessons
  // behind it once nothing is left ahead).
  const track = course.sections.slice(startSectionIndex).flatMap((s) => unitsOf(s).flatMap(lessonsOf));
  const furthest = track.reduce((last, lesson, i) => (done.has(lesson.id) ? i : last), -1);
  const ahead = track.find((l, i) => i > furthest && !done.has(l.id));
  const currentLessonId = (ahead ?? track.find((l) => !done.has(l.id)))?.id ?? null;
  const position = new Map(track.map((l, i) => [l.id, i]));

  const sections = course.sections.map((section) => {
    const units = unitsOf(section).map((unit): PathUnit => {
      const lessons = lessonsOf(unit).map((lesson): PathLesson => {
        const at = position.get(lesson.id);
        let status: LessonStatus;
        if (done.has(lesson.id)) status = 'completed';
        else if (lesson.id === currentLessonId) status = 'current';
        else if (at === undefined || at < furthest) status = 'open';
        else status = 'locked';
        return { lesson, status, playable: status !== 'locked' };
      });
      const unitStatus = lessons.every((l) => l.status === 'completed')
        ? 'completed'
        : lessons.some((l) => l.playable)
          ? 'inProgress'
          : 'locked';
      return { unit, status: unitStatus, lessons };
    });
    return {
      section,
      units,
      completedUnits: units.filter((u) => u.status === 'completed').length,
      totalUnits: units.length,
    };
  });

  return { sections, currentLessonId };
}

// Which section the path shows unfolded: the one with the current lesson,
// otherwise the last one (everything done), otherwise none.
export function defaultOpenSection(path: LearningPath): string | null {
  const current = path.sections.find((s) => s.units.some((u) => u.lessons.some((l) => l.lesson.id === path.currentLessonId)));
  return (current ?? path.sections.at(-1))?.section.id ?? null;
}

// "Learned" words of a unit: its items whose memory has reached the review
// state (SPEC §4.4).
export function learnedWordsInUnit(
  course: Course,
  unitId: string,
  memories: ReadonlyMap<string, ItemMemory>,
): { learned: number; total: number } {
  const itemIds = course.lessons.filter((l) => l.unitId === unitId).flatMap((l) => l.newItemIds);
  const learned = itemIds.filter((id) => memories.get(id)?.state === 'review').length;
  return { learned, total: itemIds.length };
}

// Where the learner left off, for the path's "Devam et" card (SPEC §8.3):
// the section, unit and lesson of the current lesson, or null when the
// course is finished.
export type PathPosition = { section: PathSection; unit: PathUnit; lesson: PathLesson };

export function currentPosition(path: LearningPath): PathPosition | null {
  if (!path.currentLessonId) return null;
  for (const section of path.sections) {
    for (const unit of section.units) {
      const lesson = unit.lessons.find((l) => l.lesson.id === path.currentLessonId);
      if (lesson) return { section, unit, lesson };
    }
  }
  return null;
}
