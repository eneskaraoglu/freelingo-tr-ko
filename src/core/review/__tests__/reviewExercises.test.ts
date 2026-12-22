import { buildCourse } from '../../content/buildCourse';
import { validCourse } from '../../content/__tests__/fixtures';
import { pairLanguages } from '../../../lang';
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

// Korean: no typing without a Korean keyboard (PROGRESS.md decision 8), letters
// that sound alike, and many short words with the same text or meaning.
describe('buildReviewExercises for look-alike words and other scripts', () => {
  const item = (id: string, text: string, meaning: string, pos: string) => ({
    id: `item.${id}`,
    text,
    translations: [meaning],
    pos,
    cefr: 'preA1' as const,
  });
  const courseOf = (items: ReturnType<typeof item>[]) => {
    const files = validCourse();
    files.items.items.push(...items);
    return { ...buildCourse(files), languages: pairLanguages('tr', 'ko') };
  };
  const extra = [
    item('v_ae', '애', 'ae', 'letter'),
    item('v_e', '에', 'e', 'letter'),
    item('c_ch', '차', 'cha', 'letter'),
    item('cha', '차', 'çay', 'noun'),
    item('appa', '아빠', 'baba', 'noun'),
    item('abeoji', '아버지', 'baba', 'noun'),
  ];
  const course = courseOf(extra);
  const all = new Set([...course.items.keys()]);

  it('asks to choose the word instead of typing it when the language needs its own keyboard', () => {
    const [ex] = buildReviewExercises(course, [memory('item.appa', 30)], all);
    expect(ex).toMatchObject({ type: 'selectMeaning', direction: 'toTarget', prompt: 'baba' });
  });

  it('never offers another word with the same meaning or the same text as a wrong choice', () => {
    for (const stability of [2, 30]) {
      for (const [id, other] of [['item.appa', '아버지'], ['item.abeoji', '아빠']] as const) {
        const [ex] = buildReviewExercises(course, [memory(id, stability)], all);
        if (ex?.type !== 'selectMeaning') throw new Error('expected selectMeaning');
        expect(ex.choices).not.toContain(other);
      }
    }
    const small = courseOf([item('c_ch', '차', 'cha', 'letter'), item('cha', '차', 'çay', 'noun')]);
    const [ex] = buildReviewExercises(small, [memory('item.cha', 2)], all);
    if (ex?.type !== 'selectMeaning') throw new Error('expected selectMeaning');
    expect(ex.choices).not.toContain('cha');
  });

  it('never asks for a single letter by ear, and never uses one as a wrong tile', () => {
    const [letter] = buildReviewExercises(course, [{ ...memory('item.v_ae', 2), reps: 1 }], all, { listening: true });
    expect(letter?.type).toBe('selectMeaning');
    const [word] = buildReviewExercises(course, [{ ...memory('item.appa', 2), reps: 1 }], all, { listening: true });
    if (word?.type !== 'listenTap') throw new Error('expected listenTap');
    for (const letterText of ['애', '에']) expect(word.distractors).not.toContain(letterText);
  });

  it('does not put two words with the same text into one matching exercise', () => {
    const due = ['item.c_ch', 'item.cha', 'item.v_ae', 'item.appa'].map((id) => memory(id, 2));
    const types = buildReviewExercises(course, due, all, { groupPairs: true }).map((e) => e.type);
    expect(types).not.toContain('matchPairs');
  });
});
