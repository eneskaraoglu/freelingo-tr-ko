import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { RawCourseFiles } from '../src/core/content/schema';

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));

// Reads one course folder (content/<course>/) without validating it.
export function loadCourseFilesFromDisk(dir: string): RawCourseFiles {
  const units: Record<string, unknown> = {};
  for (const name of readdirSync(join(dir, 'units')).filter((f) => f.endsWith('.json')).sort()) {
    units[name] = readJson(join(dir, 'units', name));
  }
  const sheets: Record<string, unknown> = {};
  if (existsSync(join(dir, 'sheets'))) {
    for (const name of readdirSync(join(dir, 'sheets')).filter((f) => f.endsWith('.json')).sort()) {
      sheets[name] = readJson(join(dir, 'sheets', name));
    }
  }
  return { course: readJson(join(dir, 'course.json')), items: readJson(join(dir, 'items.json')), units, sheets };
}

// Dataset names are the first column of the table under "## Datasets".
export function knownDatasetsFrom(markdown: string): string[] {
  const section = markdown.split(/^## /m).find((s) => s.startsWith('Datasets'));
  if (!section) return [];
  return section
    .split('\n')
    .filter((line) => line.startsWith('|') && !/^\|\s*-/.test(line))
    .map((line) => line.split('|')[1]?.trim() ?? '')
    .filter((name) => name && name !== 'Dataset');
}
