import type { CourseWords } from '../grading/typeAnswer';
import { wordsOf } from '../grading/normalize';
import type { Course } from './buildCourse';

// Every word the course teaches, per language, normalized. Used to refuse a
// "typo" that is really a different word (SPEC §6.4).
export function courseWords(course: Course): CourseWords {
  const en = new Set<string>();
  const tr = new Set<string>();
  for (const item of course.items.values()) {
    wordsOf(item.text, 'en').forEach((w) => en.add(w));
    item.translations.forEach((t) => wordsOf(t, 'tr').forEach((w) => tr.add(w)));
  }
  return { en, tr };
}
