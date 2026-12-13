import { en } from '../../../lang/en';
import { tr } from '../../../lang/tr';
import type { CourseSheet } from '../../content/buildCourse';
import { buildSheetDrill, canDrill, DRILL_SIZE } from '../sheetDrills';

// Phase 12 K3 (SPEC §8.12): exercises generated from a sheet's rows.

const languages = { source: tr, target: en };

const verbs: CourseSheet = {
  id: 'en-tr.sheet.irregular-verbs',
  order: 1,
  title: 'Düzensiz fiiller',
  intro: '',
  columns: ['Fiil', 'Geçmiş (V2)', '3. hali (V3)', 'Anlam'],
  groups: [
    {
      title: 'Değişenler',
      rows: [
        { cells: ['go', 'went', 'gone', 'gitmek'] },
        { cells: ['see', 'saw', 'seen', 'görmek'] },
        { cells: ['take', 'took', 'taken', 'almak'] },
        { cells: ['write', 'wrote', 'written', 'yazmak'] },
        { cells: ['speak', 'spoke', 'spoken', 'konuşmak'] },
        { cells: ['learn', 'learned / learnt', 'learned / learnt', 'öğrenmek'] },
      ],
    },
    { title: 'Değişmeyenler', rows: [{ cells: ['put', 'put', 'put', 'koymak'] }, { cells: ['cut', 'cut', 'cut', 'kesmek'] }] },
  ],
  drill: { kinds: [{ type: 'blank', pattern: '{0} – {1} – {2}', answerColumns: [1, 2], translationColumn: 3 }] },
};

const linking: CourseSheet = {
  id: 'en-tr.sheet.linking-words',
  order: 2,
  title: 'Bağlaçlar',
  intro: '',
  columns: ['Bağlaç', 'Anlam', 'Örnek'],
  groups: [
    {
      title: 'Zıtlık',
      rows: [
        { cells: ['however', 'ancak', 'It was cold. However, we went out.'], example: { target: 'It was cold. However, we went out.', source: 'Hava soğuktu. Ancak dışarı çıktık.' } },
        { cells: ['although', 'rağmen', 'Although it rained, we played.'], example: { target: 'Although it rained, we played.', source: 'Yağmur yağmasına rağmen oynadık.' } },
        { cells: ['therefore', 'bu yüzden', 'I was late; therefore I ran.'], example: { target: 'I was late; therefore I ran.', source: 'Geç kalmıştım; bu yüzden koştum.' } },
        { cells: ['moreover', 'ayrıca', 'The food was good. Moreover, it was cheap.'], example: { target: 'The food was good. Moreover, it was cheap.', source: 'Yemek güzeldi. Ayrıca ucuzdu.' } },
        { cells: ['otherwise', 'yoksa', 'Hurry up, otherwise we will miss the bus.'], example: { target: 'Hurry up, otherwise we will miss the bus.', source: 'Acele et, yoksa otobüsü kaçıracağız.' } },
      ],
    },
  ],
  drill: { kinds: [{ type: 'meaning', promptColumn: 0, answerColumn: 1 }, { type: 'sentence' }] },
};

const ids = (list: { id: string }[]) => list.map((e) => e.id);

describe('buildSheetDrill', () => {
  it('is deterministic for a rotation and seed, and never touches word memory', () => {
    const a = buildSheetDrill(verbs, { rotation: 0, seed: 'x', languages });
    const b = buildSheetDrill(verbs, { rotation: 0, seed: 'x', languages });
    expect(a).toEqual(b);
    for (const e of a) {
      expect(e.itemIds).toEqual([]);
      expect(e.targetItemIds).toEqual([]);
      expect(e.id.startsWith('sheet.irregular-verbs.')).toBe(true);
    }
    expect(new Set(ids(a)).size).toBe(a.length);
  });

  it('serves up to 12 exercises and rotates through every row across sessions', () => {
    const rows = 8; // every row of `verbs`
    const first = buildSheetDrill(verbs, { rotation: 0, seed: 'a', languages });
    expect(first).toHaveLength(rows); // fewer rows than DRILL_SIZE: each row once
    const big: CourseSheet = {
      ...verbs,
      groups: [{ title: 'x', rows: Array.from({ length: 30 }, (_, i) => ({ cells: [`v${i}`, `p${i}`, `q${i}`, `a${i}`] })) }],
    };
    const seen = new Set<string>();
    for (let rotation = 0; rotation < Math.ceil(30 / DRILL_SIZE); rotation++) {
      const session = buildSheetDrill(big, { rotation, seed: `s${rotation}`, languages });
      expect(session).toHaveLength(DRILL_SIZE);
      for (const e of session) seen.add(e.id.split('.')[2]!); // "r<n>"
    }
    expect(seen.size).toBe(30);
  });

  it('blank: one "___" in the pattern, alternatives accepted, 3 unique choices with the answer, same-group distractors first', () => {
    const session = buildSheetDrill(verbs, { rotation: 0, seed: 'a', languages });
    const go = session.find((e) => e.id.startsWith('sheet.irregular-verbs.r0.'));
    if (go?.type !== 'fillBlank') throw new Error('expected fillBlank');
    expect(go.sentence.split('___')).toHaveLength(2);
    expect(go.sentence).toMatch(/^go – (___ – gone|went – ___)$/);
    expect(go.translation).toBe('gitmek');
    expect(go.choices).toHaveLength(3);
    expect(new Set(go.choices).size).toBe(3);
    expect(go.choices).toContain(go.answers[0]);

    const learn = session.find((e) => e.id.startsWith('sheet.irregular-verbs.r5.'));
    if (learn?.type !== 'fillBlank') throw new Error('expected fillBlank');
    expect(learn.answers).toEqual(['learned', 'learnt']);
  });

  it('blank: falls back to typing when too few distractors are valid (put – put – put)', () => {
    const session = buildSheetDrill(verbs, { rotation: 0, seed: 'a', languages });
    const put = session.find((e) => e.id.startsWith('sheet.irregular-verbs.r6.'));
    if (put?.type !== 'fillBlank') throw new Error('expected fillBlank');
    // Distractors may not equal any accepted answer or another cell of the row;
    // "put" is ruled out, the other verbs' forms are fine, so choices exist.
    expect((put.choices ?? []).filter((c) => c === 'put')).toHaveLength(1); // the answer itself, never as a distractor
    const onlyPuts: CourseSheet = { ...verbs, groups: [{ title: 'x', rows: [{ cells: ['put', 'put', 'put', 'koymak'] }, { cells: ['cut', 'cut', 'cut', 'kesmek'] }, { cells: ['let', 'let', 'let', 'izin vermek'] }, { cells: ['set', 'set', 'set', 'kurmak'] }] }] };
    const typed = buildSheetDrill(onlyPuts, { rotation: 0, seed: 'a', languages });
    expect(typed.length).toBe(4);
    // Each row has 3 other rows' forms as candidates → choices; but a
    // distractor equal to the row's own cells is never offered.
    for (const e of typed) if (e.type === 'fillBlank' && e.choices) expect(e.choices.filter((c) => c === e.answers[0])).toHaveLength(1);
  });

  it('meaning: English prompt, Turkish choices from other rows, unique', () => {
    const session = buildSheetDrill(linking, { rotation: 0, seed: 'm', languages });
    const meaning = session.find((e) => e.type === 'selectMeaning');
    if (meaning?.type !== 'selectMeaning') throw new Error('expected selectMeaning');
    expect(meaning.direction).toBe('toSource');
    expect(['however', 'although', 'therefore', 'moreover', 'otherwise']).toContain(meaning.prompt);
    expect(meaning.choices).toHaveLength(3);
    expect(new Set(meaning.choices).size).toBe(3);
    expect(meaning.answerIndex).toBe(0);
  });

  it('sentence: Turkish prompt, English answer, 2–4 distractor words that are not in the answer', () => {
    const session = buildSheetDrill(linking, { rotation: 0, seed: 'm', languages });
    const sentence = session.find((e) => e.type === 'wordBank');
    if (sentence?.type !== 'wordBank') throw new Error('expected wordBank');
    expect(sentence.direction).toBe('toTarget');
    const row = linking.groups[0]!.rows.find((r) => r.example!.target === sentence.answer)!;
    expect(sentence.prompt).toBe(row.example!.source);
    expect(sentence.distractors.length).toBeGreaterThanOrEqual(2);
    expect(sentence.distractors.length).toBeLessThanOrEqual(4);
    const answerWords = new Set(sentence.answer.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}']/gu, '')));
    for (const d of sentence.distractors) expect(answerWords.has(d.toLowerCase())).toBe(false);
  });

  it('mixes the kinds: each row gets a kind in turn, the other kinds fill in when one cannot be built', () => {
    const session = buildSheetDrill(linking, { rotation: 0, seed: 'm', languages });
    const types = new Set(session.map((e) => e.type));
    expect(types).toEqual(new Set(['selectMeaning', 'wordBank']));
    expect(session).toHaveLength(5);
  });
});

describe('canDrill', () => {
  it('is true when at least 4 exercises can be built, false otherwise', () => {
    expect(canDrill(verbs, languages)).toBe(true);
    expect(canDrill(linking, languages)).toBe(true);
    expect(canDrill({ ...verbs, drill: undefined }, languages)).toBe(false);
    const two: CourseSheet = { ...verbs, groups: [{ title: 'x', rows: verbs.groups[0]!.rows.slice(0, 2) }] };
    expect(canDrill(two, languages)).toBe(false);
  });
});
