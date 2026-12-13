import { buildCourse } from '../buildCourse';
import { checkReleased, snapshotRelease, type ReleasedContent } from '../released';
import { validCourse } from './fixtures';

const course = () => buildCourse(validCourse());

describe('released content (progress kept across updates)', () => {
  it('records every lesson and item of a release, with the item texts', () => {
    const release = snapshotRelease(course(), { version: '1.0.0', versionCode: 1, date: '2026-10-18', schemaVersion: 3 });
    expect(release.lessonIds).toEqual(['en-tr.u01.l01', 'en-tr.u01.l02']);
    expect(release.items['item.hello']).toBe('hello');
    expect(Object.keys(release.items)).toEqual(expect.arrayContaining(['item.yes', 'item.no', 'item.please']));
  });

  it('accepts content that keeps everything released and adds more', () => {
    const released: ReleasedContent = { releases: [snapshotRelease(course(), { version: '1.0.0', versionCode: 1, date: '2026-10-18', schemaVersion: 3 })] };
    const files = validCourse();
    files.items.items.push({ id: 'item.new', text: 'new', translations: ['yeni'], cefr: 'A1' });
    expect(checkReleased(buildCourse(files), released)).toEqual([]);
  });

  it('reports a released lesson or item that is gone, and a released word whose text changed', () => {
    const released: ReleasedContent = { releases: [snapshotRelease(course(), { version: '1.0.0', versionCode: 1, date: '2026-10-18', schemaVersion: 3 })] };
    const files = validCourse();
    files.units['u01.json']!.lessons[1]!.id = 'en-tr.u01.l02b';
    files.items.items = files.items.items.map((i) => (i.id === 'item.yes' ? { ...i, text: 'yeah' } : i));
    files.items.items = files.items.items.filter((i) => i.id !== 'item.please');
    const problems = checkReleased(buildCourse(files), released);
    expect(problems).toEqual(
      expect.arrayContaining([
        expect.stringContaining('lesson en-tr.u01.l02 (released in 1.0.0) is missing'),
        expect.stringContaining('item item.please (released in 1.0.0) is missing'),
        expect.stringContaining('item item.yes changed from "yes" to "yeah"'),
      ]),
    );
  });
});
