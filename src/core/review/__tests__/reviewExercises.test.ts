import { buildCourse } from '../../content/buildCourse';
import { validCourse } from '../../content/__tests__/fixtures';
import type { ItemMemory } from '../../types';
import { buildReviewExercises } from '../reviewExercises';

const memory = (itemId: string, stability: number): ItemMemory => ({
  itemId,
  state: 'review',
  difficulty: 5,
  stability,
  due: '2026-10-18T08:00:00.000Z',
  lastReview: '2026-10-15T08:00:00.000Z',
  reps: 2,
  lapses: 0,
});

// Fixture course: items hello, yes, no, please. Authored exercises:
// l01.e01 selectMeaning (target hello), l01.e02 typeAnswer (target yes),
// l02.e01 matchPairs (targets no, please), l02.e02 wordBank (target please),
// l02.e03 listenTap (target no).
describe('buildReviewExercises (SPEC §5.5, §6.8)', () => {
  const course = buildCourse(validCourse());
  const learned = new Set(['item.hello', 'item.yes', 'item.no', 'item.please']);

  it('uses an authored recognition exercise for a recently learned word', () => {
    const [ex] = buildReviewExercises(course, [memory('item.hello', 2)], learned);
    expect(ex).toMatchObject({ id: 'en-tr.u01.l01.e01', type: 'selectMeaning' });
  });

  it('uses an authored production exercise for a stable word', () => {
    const [ex] = buildReviewExercises(course, [memory('item.yes', 10)], learned);
    expect(ex).toMatchObject({ id: 'en-tr.u01.l01.e02', type: 'typeAnswer' });
  });

  it('generates a selectMeaning exercise when no authored recognition exercise targets the word', () => {
    const [ex] = buildReviewExercises(course, [memory('item.please', 2)], learned);
    expect(ex).toMatchObject({
      id: 'review.item.please.recognition',
      type: 'selectMeaning',
      itemIds: ['item.please'],
      targetItemIds: ['item.please'],
      direction: 'toSource',
      prompt: 'please',
      answerIndex: 0,
    });
    if (ex?.type !== 'selectMeaning') throw new Error('expected selectMeaning');
    expect(ex.choices[0]).toBe('lütfen');
    expect(ex.choices).toHaveLength(3);
    expect(new Set(ex.choices).size).toBe(3);
  });

  it('generates a one-word typing exercise when no authored production exercise targets the word', () => {
    const [ex] = buildReviewExercises(course, [memory('item.hello', 10)], learned);
    expect(ex).toMatchObject({
      id: 'review.item.hello.production',
      type: 'typeAnswer',
      direction: 'toTarget',
      prompt: 'merhaba',
      answers: ['hello'],
    });
  });

  it('only uses authored exercises whose words are all already learned', () => {
    const [ex] = buildReviewExercises(course, [memory('item.no', 2)], new Set(['item.no']));
    // The authored matchPairs/listenTap also use words that are not learned yet.
    expect(ex?.id).toBe('review.item.no.recognition');
  });

  it('falls back to typing when there are too few other words for choices', () => {
    const files = validCourse();
    files.items.items = files.items.items.slice(0, 2);
    files.units['u01.json']!.lessons = [{ ...files.units['u01.json']!.lessons[0]!, exercises: [] as never }];
    const small = buildCourse(files);
    const [ex] = buildReviewExercises(small, [memory('item.hello', 2)], new Set(['item.hello', 'item.yes']));
    expect(ex?.type).toBe('typeAnswer');
  });

  it('does not repeat an exercise that covers several due words', () => {
    const exercises = buildReviewExercises(course, [memory('item.no', 2), memory('item.please', 2)], learned);
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
  });
});

// Phase 12 R6: more variety in review and practice sessions, behind options
// so lessons and the jump test keep the old behaviour.
describe('buildReviewExercises – generated variety (SPEC §5.5, Phase 12 R6)', () => {
  // n single-word items, no authored exercises, all learned.
  function plainCourse(n: number) {
    const files = validCourse();
    const words = ['apple', 'bread', 'cheese', 'dog', 'egg', 'fish', 'goat', 'house', 'ice'];
    const turkish = ['elma', 'ekmek', 'peynir', 'köpek', 'yumurta', 'balık', 'keçi', 'ev', 'buz'];
    files.items.items = words.slice(0, n).map((w, i) => ({ id: `item.${w}`, text: w, translations: [turkish[i]!], pos: 'noun', cefr: 'preA1' }));
    files.units['u01.json']!.lessons = [
      { ...files.units['u01.json']!.lessons[0]!, newItemIds: files.items.items.map((i) => i.id), exercises: [] as never },
    ];
    const course = buildCourse(files);
    return { course, learned: new Set(files.items.items.map((i) => i.id)), ids: files.items.items.map((i) => i.id) };
  }
  const recognition = (ids: string[], extra: Partial<ItemMemory> = {}) => ids.map((id) => ({ ...memory(id, 2), ...extra }));

  it('groups four recognition words without authored exercises into one matchPairs, only when asked', () => {
    const { course, learned, ids } = plainCourse(4);
    const grouped = buildReviewExercises(course, recognition(ids), learned, { groupPairs: true });
    expect(grouped).toHaveLength(1);
    expect(grouped[0]).toMatchObject({ id: `review.pairs.${ids.join('+')}`, type: 'matchPairs', itemIds: ids, targetItemIds: ids });
    if (grouped[0]?.type !== 'matchPairs') throw new Error('expected matchPairs');
    expect(grouped[0].pairs).toEqual(ids.map((id) => ({ itemId: id, target: id.slice(5), source: course.items.get(id)!.translations[0] })));

    const plain = buildReviewExercises(course, recognition(ids), learned);
    expect(plain.map((e) => e.type)).toEqual(['selectMeaning', 'selectMeaning', 'selectMeaning', 'selectMeaning']);
  });

  it('makes one group of five, and four plus singles for six', () => {
    const five = plainCourse(5);
    const g5 = buildReviewExercises(five.course, recognition(five.ids), five.learned, { groupPairs: true });
    expect(g5.map((e) => e.type)).toEqual(['matchPairs']);
    expect(g5[0]?.itemIds).toHaveLength(5);

    const six = plainCourse(6);
    const g6 = buildReviewExercises(six.course, recognition(six.ids), six.learned, { groupPairs: true });
    expect(g6.map((e) => e.type)).toEqual(['matchPairs', 'selectMeaning', 'selectMeaning']);
    expect(g6[0]?.itemIds).toEqual(six.ids.slice(0, 4));
  });

  it('keeps a word with an authored exercise out of the pairs', () => {
    const course = buildCourse(validCourse());
    const learned = new Set(['item.hello', 'item.yes', 'item.no', 'item.please']);
    // hello has an authored selectMeaning; the other three are too few for a group.
    const built = buildReviewExercises(course, recognition(['item.hello', 'item.yes', 'item.please', 'item.no']), learned, { groupPairs: true });
    expect(built[0]).toMatchObject({ id: 'en-tr.u01.l01.e01' });
    expect(built.some((e) => e.type === 'matchPairs')).toBe(false);
  });

  it('generates a listening exercise on every other repetition when listening is on', () => {
    const { course, learned, ids } = plainCourse(4);
    const odd = { ...memory(ids[0]!, 2), reps: 3 };
    const [listen] = buildReviewExercises(course, [odd], learned, { listening: true });
    expect(listen).toMatchObject({ id: `review.${ids[0]}.listen`, type: 'listenTap', answer: 'apple', slowAudio: true });
    if (listen?.type !== 'listenTap') throw new Error('expected listenTap');
    expect(listen.distractors.length).toBeGreaterThanOrEqual(2);
    expect(listen.distractors).not.toContain('apple');

    const even = { ...memory(ids[0]!, 2), reps: 2 };
    expect(buildReviewExercises(course, [even], learned, { listening: true })[0]?.type).toBe('selectMeaning');
    expect(buildReviewExercises(course, [odd], learned, { listening: false })[0]?.type).toBe('selectMeaning');
    expect(buildReviewExercises(course, [odd], learned)[0]?.type).toBe('selectMeaning');
  });

  it('asks for the English word (tr→en) when the word has lapses', () => {
    const { course, learned, ids } = plainCourse(4);
    const lapsed = { ...memory(ids[1]!, 2), lapses: 2 };
    const [ex] = buildReviewExercises(course, [lapsed], learned);
    expect(ex).toMatchObject({ type: 'selectMeaning', direction: 'toTarget', prompt: 'ekmek', answerIndex: 0 });
    if (ex?.type !== 'selectMeaning') throw new Error('expected selectMeaning');
    expect(ex.choices[0]).toBe('bread');
    expect(new Set(ex.choices).size).toBe(3);
  });
});
