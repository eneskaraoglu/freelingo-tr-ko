import { buildCourse } from '../buildCourse';
import { courseWords } from '../courseWords';
import { validCourse } from './fixtures';

describe('courseWords (SPEC §6.4: a typo must not be another real word)', () => {
  it('collects the target words and the source translations, normalized', () => {
    const words = courseWords(buildCourse(validCourse()));
    expect([...words.target].sort()).toEqual(['hello', 'no', 'please', 'yes']);
    expect(words.source.has('merhaba')).toBe(true);
    expect(words.source.has('hayır')).toBe(true);
  });

  it('counts an item’s inflected forms as real words too', () => {
    const files = validCourse();
    files.items.items[0]!.forms = ['Hellos'];
    expect(courseWords(buildCourse(files)).target.has('hellos')).toBe(true);
  });
});
