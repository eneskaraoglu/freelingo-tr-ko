// npm run content:release -- <version> <versionCode>
// Records the lessons and items of the release being uploaded to Google
// Play in content/<pairId>/released.json (docs/RELEASE.md §5). From then on
// tests fail if a later change removes one of them or changes a word's text.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { langPair } from '../src/config/langPair';
import { buildCourse } from '../src/core/content/buildCourse';
import { snapshotRelease, type ReleasedContent } from '../src/core/content/released';
import type { CourseFiles } from '../src/core/content/schema';
import { validateCourse } from '../src/core/content/validate';
import { localDateString } from '../src/core/dates';
import { SCHEMA_VERSION } from '../src/data/migrations';
import { loadCourseFilesFromDisk } from './contentFiles';

const [version, versionCodeArg] = process.argv.slice(2);
const versionCode = Number(versionCodeArg);
if (!version || !Number.isInteger(versionCode) || versionCode < 1) {
  console.error('Usage: npm run content:release -- <version> <versionCode>   e.g. 1.0.0 1');
  process.exit(1);
}

const dir = join(__dirname, '..', 'content', langPair.pairId);
const files = loadCourseFilesFromDisk(dir);
const { errors } = validateCourse(files);
if (errors.length) {
  console.error(`Content has ${errors.length} validation error(s); run npm run validate:content first.`);
  process.exit(1);
}

const path = join(dir, 'released.json');
const released: ReleasedContent = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { releases: [] };
if (released.releases.some((r) => r.versionCode === versionCode)) {
  console.error(`versionCode ${versionCode} is already recorded.`);
  process.exit(1);
}

const newSchema = !released.releases.some((r) => r.schemaVersion === SCHEMA_VERSION);
const release = snapshotRelease(buildCourse(files as CourseFiles), {
  version,
  versionCode,
  date: localDateString(new Date()),
  schemaVersion: SCHEMA_VERSION,
});
released.releases.push(release);
writeFileSync(path, `${JSON.stringify(released, null, 2)}\n`);
console.log(`Recorded ${version} (${versionCode}): ${release.lessonIds.length} lessons, ${Object.keys(release.items).length} items, schema v${SCHEMA_VERSION}.`);
if (newSchema) {
  console.log(`New database schema: add src/data/__tests__/releases/${version}.sql with sample learner data (copy the last one).`);
}
