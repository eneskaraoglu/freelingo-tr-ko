import { pairLanguages, type PairLanguages } from '../../lang';
import type { ContentItem, CourseFiles, Exercise, SheetFile } from './schema';

// The in-memory course the app works with (SPEC §3.1): unit files
// flattened, parent IDs filled in, everything in path order.

export type CourseSection = { id: string; order: number; cefr: string; title: string };
export type CourseUnit = {
  id: string;
  sectionId: string;
  order: number;
  title: string;
  canDo: string;
  guidebook: string;
  lessonIds: string[];
};
export type CourseLesson = {
  id: string;
  unitId: string;
  order: number;
  kind: 'learn' | 'unitReview' | 'sectionReview';
  newItemIds: string[];
  exerciseIds: string[];
};
export type CourseExercise = Exercise & { lessonId: string };
export type CourseSheet = SheetFile; // SPEC §9.5, kept as authored

export type Course = {
  id: string;
  title: string;
  // Profiles of the course's source and target language (src/lang).
  languages: PairLanguages;
  contentVersion: number;
  sections: CourseSection[];
  units: CourseUnit[];
  lessons: CourseLesson[];
  exercises: Map<string, CourseExercise>;
  items: Map<string, ContentItem>;
  sheets: CourseSheet[];
};

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

// Expects files that passed validateCourse.
export function buildCourse(files: CourseFiles): Course {
  const sections: CourseSection[] = [];
  const units: CourseUnit[] = [];
  const lessons: CourseLesson[] = [];
  const exercises = new Map<string, CourseExercise>();

  for (const s of [...files.course.sections].sort(byOrder)) {
    sections.push({ id: s.id, order: s.order, cefr: s.cefr, title: s.title });
    const sectionUnits = s.unitFiles
      .map((name) => files.units[name])
      .filter((u): u is NonNullable<typeof u> => u !== undefined)
      .sort(byOrder);

    for (const u of sectionUnits) {
      const unitLessons = [...u.lessons].sort(byOrder);
      units.push({
        id: u.id,
        sectionId: u.sectionId,
        order: u.order,
        title: u.title,
        canDo: u.canDo,
        guidebook: u.guidebook,
        lessonIds: unitLessons.map((l) => l.id),
      });
      for (const l of unitLessons) {
        lessons.push({
          id: l.id,
          unitId: u.id,
          order: l.order,
          kind: l.kind,
          newItemIds: l.newItemIds,
          exerciseIds: l.exercises.map((e) => e.id),
        });
        for (const e of l.exercises) exercises.set(e.id, { ...e, lessonId: l.id });
      }
    }
  }

  return {
    id: files.course.id,
    title: files.course.title,
    languages: pairLanguages(files.course.sourceLang, files.course.targetLang),
    contentVersion: files.course.contentVersion,
    sections,
    units,
    lessons,
    exercises,
    items: new Map(files.items.items.map((i) => [i.id, i])),
    sheets: (files.course.sheetFiles ?? [])
      .map((name) => files.sheets?.[name])
      .filter((s): s is SheetFile => s !== undefined)
      .sort(byOrder),
  };
}
