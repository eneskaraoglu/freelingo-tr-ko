import type { CourseWords } from '../grading/typeAnswer';
import { wordsOf } from '../grading/normalize';
import type { Course } from './buildCourse';

// Every word the course teaches, per side, normalized. Used to refuse a
// "typo" that is really a different word (SPEC §6.4).
export function courseWords(course: Course): CourseWords {
  const { source: sourceLang, target: targetLang } = course.languages;
  const target = new Set<string>();
  const source = new Set<string>();
  for (const item of course.items.values()) {
    for (const text of [item.text, ...(item.forms ?? [])]) wordsOf(text, targetLang).forEach((w) => target.add(w));
    item.translations.forEach((t) => wordsOf(t, sourceLang).forEach((w) => source.add(w)));
  }
  return { source, target };
}
