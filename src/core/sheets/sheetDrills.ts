import type { LanguageProfile, PairLanguages } from '../../lang';
import type { CourseExercise, CourseSheet } from '../content/buildCourse';
import type { SheetDrillKind } from '../content/schema';
import { normalizeAnswer } from '../grading/normalize';
import { tileWords } from '../grading/tiles';
import { seededShuffle } from '../shuffle';

// Exercises generated from a reference sheet's rows (SPEC §8.12, §6.8).
// Pure and deterministic. The exercises carry no item ids, so a drill is
// scored and earns XP but never rates word memory (Phase 12 decision 3).
//
// Rotation: rows are shuffled once per sheet (seeded by the sheet id) and a
// session takes the next DRILL_SIZE rows from `rotation × DRILL_SIZE`, so
// consecutive sessions cover the whole sheet. `seed` varies the choices.
export const DRILL_SIZE = 12;
const MIN_DRILL = 4;

type Row = { index: number; group: number; cells: string[]; example?: { target: string; source: string } };

export function buildSheetDrill(
  sheet: CourseSheet,
  options: { rotation: number; seed: string; size?: number; languages: PairLanguages },
): CourseExercise[] {
  const kinds = sheet.drill?.kinds ?? [];
  if (kinds.length === 0) return [];
  const size = options.size ?? DRILL_SIZE;
  const rows = allRows(sheet);
  const order = seededShuffle(rows, sheet.id);
  const start = rows.length === 0 ? 0 : (options.rotation * size) % rows.length;
  const picked = Array.from({ length: Math.min(size, rows.length) }, (_, i) => order[(start + i) % rows.length]!);

  const exercises: CourseExercise[] = [];
  const used = new Set<string>();
  picked.forEach((row, i) => {
    // Each row gets a kind in turn; the other kinds fill in when one cannot be built.
    for (let k = 0; k < kinds.length; k++) {
      const kind = kinds[(options.rotation + i + k) % kinds.length]!;
      const exercise = build(sheet, rows, row, kind, options.rotation + i, options.seed, options.languages);
      if (exercise && !used.has(exercise.id)) {
        used.add(exercise.id);
        exercises.push(exercise);
        break;
      }
    }
  });
  return exercises;
}

// True when the sheet can give at least a short session (rule 12).
export function canDrill(sheet: CourseSheet, languages: PairLanguages): boolean {
  const kinds = sheet.drill?.kinds ?? [];
  if (kinds.length === 0) return false;
  const rows = allRows(sheet);
  let n = 0;
  for (const row of rows) {
    if (kinds.some((kind) => build(sheet, rows, row, kind, 0, 'check', languages) !== null)) n++;
    if (n >= MIN_DRILL) return true;
  }
  return false;
}

function allRows(sheet: CourseSheet): Row[] {
  let index = 0;
  return sheet.groups.flatMap((g, group) => g.rows.map((r) => ({ index: index++, group, cells: r.cells, example: r.example })));
}

const slug = (sheet: CourseSheet) => sheet.id.slice(sheet.id.lastIndexOf('.') + 1);
const alternatives = (cell: string) => cell.split(' / ').map((s) => s.trim()).filter(Boolean);
const same = (a: string, b: string, lang: LanguageProfile) => normalizeAnswer(a, lang) === normalizeAnswer(b, lang);

// Other rows' cells of one column, same group first, deterministic order.
function candidates(rows: Row[], row: Row, column: number, seed: string): string[] {
  const others = rows.filter((r) => r.index !== row.index);
  const ranked = [...seededShuffle(others.filter((r) => r.group === row.group), seed), ...seededShuffle(others.filter((r) => r.group !== row.group), seed)];
  return ranked.flatMap((r) => alternatives(r.cells[column] ?? '').slice(0, 1));
}

function distinct(values: string[], lang: LanguageProfile, exclude: string[], count: number): string[] {
  const out: string[] = [];
  for (const v of values) {
    if (exclude.some((x) => same(x, v, lang)) || out.some((x) => same(x, v, lang))) continue;
    out.push(v);
    if (out.length === count) break;
  }
  return out;
}

function build(
  sheet: CourseSheet,
  rows: Row[],
  row: Row,
  kind: SheetDrillKind,
  turn: number,
  seed: string,
  { source, target }: PairLanguages,
): CourseExercise | null {
  const base = { lessonId: sheet.id, itemIds: [] as string[], targetItemIds: [] as string[] };
  const rowSeed = `${seed}.${sheet.id}.r${row.index}`;
  switch (kind.type) {
    case 'blank': {
      const column = kind.answerColumns[turn % kind.answerColumns.length]!;
      const cell = row.cells[column];
      if (!cell) return null;
      const answers = alternatives(cell);
      // An empty cell (a sentence that starts with the answer) must not leave a stray space.
      const sentence = kind.pattern
        .replace(/\{(\d+)\}/g, (_, i) => (Number(i) === column ? '___' : (row.cells[Number(i)] ?? '')))
        .replace(/\s+/g, ' ')
        .trim();
      // Distractors: the same column of other rows, never an accepted answer
      // or another cell of this row (put – put – put).
      const exclude = [...answers, ...row.cells.flatMap(alternatives)];
      const choices = distinct(candidates(rows, row, column, rowSeed), target, exclude, 2);
      const translation = kind.translationColumn !== undefined ? row.cells[kind.translationColumn] : undefined;
      return {
        ...base,
        id: `sheet.${slug(sheet)}.r${row.index}.blank${column}`,
        type: 'fillBlank',
        sentence,
        answers,
        ...(translation ? { translation } : {}),
        ...(choices.length === 2 ? { choices: seededShuffle([answers[0]!, ...choices], rowSeed) } : {}),
      };
    }
    case 'meaning': {
      const prompt = row.cells[kind.promptColumn];
      const answer = alternatives(row.cells[kind.answerColumn] ?? '')[0];
      if (!prompt || !answer) return null;
      const wrong = distinct(candidates(rows, row, kind.answerColumn, rowSeed), source, [answer], 2);
      if (wrong.length < 2) return null;
      return {
        ...base,
        id: `sheet.${slug(sheet)}.r${row.index}.meaning`,
        type: 'selectMeaning',
        direction: 'toSource',
        prompt,
        choices: [answer, ...wrong],
        answerIndex: 0, // the screen shuffles the order
      };
    }
    case 'sentence': {
      if (!row.example) return null;
      const answerWords = new Set(tileWords(row.example.target).map((w) => normalizeAnswer(w, target)));
      const pool = seededShuffle(rows.filter((r) => r.index !== row.index && r.example), rowSeed)
        .flatMap((r) => tileWords(r.example!.target))
        .filter((w) => !answerWords.has(normalizeAnswer(w, target)));
      const distractors = distinct(pool, target, [], 3);
      if (distractors.length < 2) return null;
      return {
        ...base,
        id: `sheet.${slug(sheet)}.r${row.index}.sentence`,
        type: 'wordBank',
        direction: 'toTarget',
        prompt: row.example.source,
        answer: row.example.target,
        distractors,
      };
    }
  }
}
