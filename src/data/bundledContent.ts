import { langPair } from '../config/langPair';
import { buildCourse, type Course } from '../core/content/buildCourse';
import type { CourseFiles } from '../core/content/schema';
import { validateCourse } from '../core/content/validate';
import { bundledCourse, bundledItems, bundledSheets, bundledUnits } from './bundledContent.generated';

// Content ships inside the app (SPEC §9.1). Metro needs static imports, so
// they are generated from course.json into bundledContent.generated.ts by
// `npm run content:index`; tests/contentIndex.test.ts fails when it is stale.
export { bundledCourse, bundledItems, bundledReleased, bundledSheets, bundledUnits } from './bundledContent.generated';

const files = { course: bundledCourse, items: bundledItems, units: bundledUnits, sheets: bundledSheets };

let cached: Course | null = null;

export function loadBundledCourse(): Course {
  if (cached) return cached;
  const { errors } = validateCourse(files, { pair: langPair });
  if (errors.length > 0) {
    const first = errors[0]!;
    throw new Error(`Invalid bundled content (${errors.length} errors), first: ${first.file} ${first.id ?? ''} ${first.message}`);
  }
  cached = buildCourse(files as CourseFiles);
  return cached;
}
