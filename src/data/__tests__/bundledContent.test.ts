import { langPair } from '../../config/langPair';
import { checkReleased, type ReleasedContent } from '../../core/content/released';
import { validateCourse } from '../../core/content/validate';
import { buildSheetDrill, DRILL_SIZE } from '../../core/sheets/sheetDrills';
import { bundledCourse, bundledItems, bundledReleased, bundledSheets, bundledUnits, loadBundledCourse } from '../bundledContent';

const listedUnits = bundledCourse.sections.flatMap((s) => s.unitFiles);

describe('loadBundledCourse', () => {
  it('loads and validates the course of this app’s language pair', () => {
    const course = loadBundledCourse();
    expect(course.id).toBe(langPair.pairId);
    expect(course.lessons.length).toBeGreaterThan(0);
    expect(course.exercises.size).toBeGreaterThan(0);
  });

  it('bundles every unit, with no content warnings (lesson sizes, SPEC §9.4)', () => {
    expect(Object.keys(bundledUnits).sort()).toEqual([...listedUnits].sort());
    expect(validateCourse({ course: bundledCourse, items: bundledItems, units: bundledUnits }, { pair: langPair }).warnings).toEqual([]);
  });

  it('keeps every lesson and word of every Google Play release, so updates never lose progress', () => {
    // JSON imports type each release separately; the file's shape is ReleasedContent.
    expect(checkReleased(loadBundledCourse(), bundledReleased as ReleasedContent)).toEqual([]);
  });

  it('returns the same course object on repeated calls', () => {
    expect(loadBundledCourse()).toBe(loadBundledCourse());
  });
});

describe('bundled sheets (SPEC §9.5)', () => {
  it('bundles every sheet listed in course.json', () => {
    const built = loadBundledCourse();
    const listed = (bundledCourse as { sheetFiles?: string[] }).sheetFiles ?? [];
    expect(Object.keys(bundledSheets).sort()).toEqual([...listed].sort());
    expect(built.sheets.map((s) => s.id)).toHaveLength(listed.length);
  });

  it('every bundled sheet with a drill fills three consecutive sessions (Phase 12 K5)', () => {
    const built = loadBundledCourse();
    for (const sheet of built.sheets.filter((s) => s.drill)) {
      for (let rotation = 0; rotation < 3; rotation++) {
        expect(buildSheetDrill(sheet, { rotation, seed: `t${rotation}`, languages: built.languages })).toHaveLength(DRILL_SIZE);
      }
    }
  });
});
