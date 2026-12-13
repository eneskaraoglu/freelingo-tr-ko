import { z } from 'zod';

import { pairLanguages, type PairLanguages } from '../../lang';
import { normalizeAnswer, wordsOf } from '../grading/normalize';
import { canDrill } from '../sheets/sheetDrills';
import { answerSide } from './direction';
import {
  CourseFileSchema,
  ItemsFileSchema,
  UnitFileSchema,
  type CourseFile,
  type Exercise,
  type ItemsFile,
  type RawCourseFiles,
  SheetFileSchema,
  type SheetFile,
  type UnitFile,
} from './schema';

// SPEC §9.4. Each issue names the file, the ID and the rule that failed.
export type ContentRule =
  | 'schema'
  | 'uniqueId'
  | 'idPrefix'
  | 'reference'
  | 'targetSubset'
  | 'introduction'
  | 'introductionOrder'
  | 'choices'
  | 'pairs'
  | 'distractors'
  | 'answers'
  | 'lessonSize'
  | 'source'
  | 'order'
  | 'guidebook'
  | 'sectionReview'
  | 'blank'
  | 'dialogue'
  | 'reading'
  | 'sheet'
  | 'language'
  | 'lex';

export type ContentIssue = { rule: ContentRule; file: string; id?: string; message: string };
export type ValidationResult = { errors: ContentIssue[]; warnings: ContentIssue[] };

// `pair`: the app's language pair (langpair.json); the course must be for it.
export function validateCourse(
  raw: RawCourseFiles,
  options: { knownDatasets?: string[]; pair?: { sourceLang: string; targetLang: string } } = {},
): ValidationResult {
  const errors: ContentIssue[] = [];
  const warnings: ContentIssue[] = [];
  const error = (rule: ContentRule, file: string, message: string, id?: string) =>
    errors.push({ rule, file, id, message });

  // Rule 1 – every file matches the schema. Later rules need valid files.
  const parse = <T>(schema: { safeParse(v: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown, file: string): T | null => {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    for (const issue of result.error.issues) {
      error('schema', file, `${issue.path.map(String).join('.') || '(root)'}: ${issue.message}`);
    }
    return null;
  };
  const course = parse<CourseFile>(CourseFileSchema, raw.course, 'course.json');
  const items = parse<ItemsFile>(ItemsFileSchema, raw.items, 'items.json');
  const units = new Map<string, UnitFile>();
  for (const [name, value] of Object.entries(raw.units)) {
    const unit = parse<UnitFile>(UnitFileSchema, value, `units/${name}`);
    if (unit) units.set(name, unit);
  }
  const sheets = new Map<string, SheetFile>();
  for (const [name, value] of Object.entries(raw.sheets ?? {})) {
    const sheet = parse<SheetFile>(SheetFileSchema, value, `sheets/${name}`);
    if (sheet) sheets.set(name, sheet);
  }
  if (!course || !items || errors.length > 0) return { errors, warnings };

  // Rule 13 – the course's languages have profiles and match the app's pair.
  let languages: PairLanguages;
  try {
    languages = pairLanguages(course.sourceLang, course.targetLang);
  } catch (e) {
    error('language', 'course.json', (e as Error).message);
    return { errors, warnings };
  }
  const { pair } = options;
  if (pair && (pair.sourceLang !== course.sourceLang || pair.targetLang !== course.targetLang)) {
    error('language', 'course.json', `the course is ${course.sourceLang} -> ${course.targetLang}, the app is ${pair.sourceLang} -> ${pair.targetLang} (langpair.json)`);
  }

  // Rule 14 – word details (lex) follow the target language's profile.
  const { lexSchema } = languages.target;
  for (const item of items.items) {
    if (item.lex === undefined) continue;
    if (!lexSchema) {
      error('lex', 'items.json', `"${course.targetLang}" has no word details (lexSchema in src/lang)`, item.id);
      continue;
    }
    const result = lexSchema.safeParse(item.lex);
    if (!result.success) error('lex', 'items.json', z.prettifyError(result.error).replace(/\n/g, ' '), item.id);
  }

  const itemIds = new Set(items.items.map((i) => i.id));
  const sectionIds = new Set(course.sections.map((s) => s.id));
  const prefix = `${course.id}.`;

  // Units in path order (sections by order, then the unit files they list).
  const ordered: { file: string; unit: UnitFile }[] = [];
  for (const section of [...course.sections].sort((a, b) => a.order - b.order)) {
    for (const name of section.unitFiles) {
      const unit = units.get(name);
      if (unit) ordered.push({ file: `units/${name}`, unit });
      else error('reference', `units/${name}`, `listed in section ${section.id} but the file is missing`);
    }
  }
  for (const { unit } of ordered) unit.lessons.sort((a, b) => a.order - b.order);
  // Sheets in the order course.json lists them (SPEC §9.5).
  const orderedSheets: { file: string; sheet: SheetFile }[] = [];
  for (const name of course.sheetFiles ?? []) {
    const sheet = sheets.get(name);
    if (sheet) orderedSheets.push({ file: `sheets/${name}`, sheet });
    else error('reference', `sheets/${name}`, 'listed in course.json but the file is missing');
  }

  // Rule 2 – unique IDs with the right prefix.
  const seen = new Map<string, string>();
  const registerId = (id: string, file: string, isItem: boolean) => {
    if (seen.has(id)) error('uniqueId', file, `ID also used in ${seen.get(id)}`, id);
    else seen.set(id, file);
    const ok = isItem ? id.startsWith('item.') : id.startsWith(prefix);
    if (!ok) error('idPrefix', file, `must start with "${isItem ? 'item.' : prefix}"`, id);
  };
  course.sections.forEach((s) => registerId(s.id, 'course.json', false));
  items.items.forEach((i) => registerId(i.id, 'items.json', true));
  for (const { file, unit } of ordered) {
    registerId(unit.id, file, false);
    for (const lesson of unit.lessons) {
      registerId(lesson.id, file, false);
      lesson.exercises.forEach((e) => registerId(e.id, file, false));
    }
  }

  for (const { file, sheet } of orderedSheets) registerId(sheet.id, file, false);

  // Rules 3 and 4 – references exist; targets are used by the exercise.
  const checkItemRefs = (ids: string[], file: string, ownerId: string) => {
    const missing = ids.filter((id) => !itemIds.has(id));
    if (missing.length) error('reference', file, `unknown item(s): ${missing.join(', ')}`, ownerId);
  };
  for (const { file, unit } of ordered) {
    if (!sectionIds.has(unit.sectionId)) error('reference', file, `unknown section ${unit.sectionId}`, unit.id);
    for (const lesson of unit.lessons) {
      checkItemRefs(lesson.newItemIds, file, lesson.id);
      for (const ex of lesson.exercises) {
        const pairIds = ex.type === 'matchPairs' ? ex.pairs.map((p) => p.itemId) : [];
        checkItemRefs([...new Set([...ex.itemIds, ...ex.targetItemIds, ...pairIds])], file, ex.id);
        if (ex.targetItemIds.length === 0 || ex.targetItemIds.some((t) => !ex.itemIds.includes(t))) {
          error('targetSubset', file, 'targetItemIds must be a non-empty subset of itemIds', ex.id);
        }
      }
    }
  }

  // Rule 5 – each item introduced exactly once, and never used before that.
  const introducedAt = new Map<string, number>();
  const introCount = new Map<string, number>();
  let lessonIndex = 0;
  for (const { unit } of ordered) {
    for (const lesson of unit.lessons) {
      for (const id of lesson.newItemIds) {
        introCount.set(id, (introCount.get(id) ?? 0) + 1);
        if (!introducedAt.has(id)) introducedAt.set(id, lessonIndex);
      }
      lessonIndex++;
    }
  }
  for (const id of itemIds) {
    const count = introCount.get(id) ?? 0;
    if (count !== 1) error('introduction', 'items.json', `introduced in ${count} lessons, expected exactly 1`, id);
  }
  lessonIndex = 0;
  for (const { file, unit } of ordered) {
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) {
        const early = ex.itemIds.filter((id) => (introducedAt.get(id) ?? -1) > lessonIndex);
        if (early.length) error('introductionOrder', file, `uses items before they are introduced: ${early.join(', ')}`, ex.id);
      }
      lessonIndex++;
    }
  }

  // Rule 6 – exercise-specific limits.
  for (const { file, unit } of ordered) {
    for (const lesson of unit.lessons) {
      for (const ex of lesson.exercises) checkExercise(ex, file, error, languages);
    }
  }

  // Rule 7 – lesson sizes (warnings only, so drafts can be saved).
  for (const { file, unit } of ordered) {
    for (const lesson of unit.lessons) {
      const warn = (message: string) => warnings.push({ rule: 'lessonSize', file, id: lesson.id, message });
      const n = lesson.exercises.length;
      if (n < 10 || n > 15) warn(`${n} exercises; SPEC §4.1 expects 10–15`);
      const fresh = lesson.newItemIds.length;
      if (lesson.kind === 'learn' && (fresh < 6 || fresh > 10)) warn(`${fresh} new items; learn lessons expect 6–10`);
      if (lesson.kind !== 'learn' && fresh > 0) warn('reviews should introduce no new items');
    }
  }

  // Rule 8 – external text names a dataset listed in docs/CONTENT_SOURCES.md.
  const known = new Set(options.knownDatasets ?? []);
  const checkSource = (source: { dataset: string; ref?: string; authors?: string[] } | undefined, file: string, id: string) => {
    if (source && !known.has(source.dataset)) {
      error('source', file, `dataset "${source.dataset}" is not listed in docs/CONTENT_SOURCES.md`, id);
    } else if (source?.dataset === 'Tatoeba' && (!/^\d+\/\d+$/.test(source.ref ?? '') || !source.authors?.length)) {
      // Needed for the credits list (CC BY).
      error('source', file, 'a Tatoeba source needs ref "<English ID>/<Turkish ID>" and its authors', id);
    }
  };
  items.items.forEach((i) => checkSource(i.source, 'items.json', i.id));
  for (const { file, unit } of ordered) {
    for (const lesson of unit.lessons) lesson.exercises.forEach((e) => checkSource(e.source, file, e.id));
  }

  // Rule 9 – order values unique and consecutive within their parent.
  const checkOrder = (orders: number[], file: string, parentId: string, what: string) => {
    const sorted = [...orders].sort((a, b) => a - b);
    if (sorted.some((o, i) => o !== i + 1)) error('order', file, `${what} order must be 1..${orders.length}, got ${sorted.join(',')}`, parentId);
  };
  checkOrder(course.sections.map((s) => s.order), 'course.json', course.id, 'section');
  for (const section of course.sections) {
    const inSection = ordered.filter(({ unit }) => unit.sectionId === section.id);
    checkOrder(inSection.map(({ unit }) => unit.order), 'course.json', section.id, 'unit');
  }
  for (const { file, unit } of ordered) checkOrder(unit.lessons.map((l) => l.order), file, unit.id, 'lesson');
  if (orderedSheets.length) checkOrder(orderedSheets.map(({ sheet }) => sheet.order), 'course.json', course.id, 'sheet');

  // Rule 10 – guidebooks use only the Markdown the app shows (core/markdown.ts):
  // no tables, and "## " is the only heading level.
  for (const { file, unit } of ordered) {
    for (const line of unit.guidebook.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('|')) error('guidebook', file, `tables are not shown: "${trimmed}"`, unit.id);
      else if (/^#+ /.test(trimmed) && !trimmed.startsWith('## ')) {
        error('guidebook', file, `only "## " headings are shown: "${trimmed}"`, unit.id);
      }
    }
  }

  // Rule 10 for sheet intros: the same limited Markdown as guidebooks.
  for (const { file, sheet } of orderedSheets) {
    for (const line of sheet.intro.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('|')) error('guidebook', file, `tables are not shown: "${trimmed}"`, sheet.id);
      else if (/^#+ /.test(trimmed) && !trimmed.startsWith('## ')) {
        error('guidebook', file, `only "## " headings are shown: "${trimmed}"`, sheet.id);
      }
    }
  }

  // Rule 12 – sheets (SPEC §9.5): references, cell counts, drill columns,
  // and enough rows for a drill (the generator in core/sheets refines this).
  const unitIds = new Set(ordered.map(({ unit }) => unit.id));
  for (const { file, sheet } of orderedSheets) {
    const fail = (message: string) => {
      drillOk = false;
      error('sheet', file, message, sheet.id);
    };
    let drillOk = true;
    const rows = sheet.groups.flatMap((g) => g.rows);
    const missingUnits = (sheet.relatedUnitIds ?? []).filter((id) => !unitIds.has(id));
    if (missingUnits.length) error('reference', file, `unknown unit(s): ${missingUnits.join(', ')}`, sheet.id);
    checkItemRefs(rows.map((r) => r.itemId).filter((id): id is string => id !== undefined), file, sheet.id);
    rows.forEach((row, i) => {
      if (row.cells.length !== sheet.columns.length) fail(`row ${i + 1} has ${row.cells.length} cells, expected ${sheet.columns.length}`);
    });
    if (sheet.drill) {
      const n = sheet.columns.length;
      const inRange = (c: number) => c < n;
      for (const kind of sheet.drill.kinds) {
        if (kind.type === 'meaning' && (!inRange(kind.promptColumn) || !inRange(kind.answerColumn))) fail('drill columns are out of range');
        if (kind.type === 'blank') {
          const used = [...kind.pattern.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1]));
          const translationOk = kind.translationColumn === undefined || inRange(kind.translationColumn);
          if (used.some((c) => !inRange(c)) || !kind.answerColumns.every(inRange) || !translationOk) fail('drill columns are out of range');
          else if (!kind.answerColumns.every((c) => used.includes(c))) fail('every answer column must appear in the blank pattern');
        }
        if (kind.type === 'sentence' && rows.filter((r) => r.example).length < 4) fail('a sentence drill needs at least 4 rows with an example');
      }
      if (rows.length < 4) fail('a drill needs at least 4 rows');
      // The generator itself decides what can be built (core/sheets/sheetDrills.ts).
      else if (drillOk && !canDrill(sheet, languages)) fail('the drill yields fewer than 4 exercises');
    }
  }

  // Rule 11 – a section review closes its section: the last lesson of the
  // section's last unit.
  for (const section of course.sections) {
    const inSection = ordered.filter(({ unit }) => unit.sectionId === section.id);
    inSection.forEach(({ file, unit }, u) => {
      unit.lessons.forEach((lesson, i) => {
        const last = u === inSection.length - 1 && i === unit.lessons.length - 1;
        if (lesson.kind === 'sectionReview' && !last) {
          error('sectionReview', file, 'a section review must be the last lesson of the last unit of its section', lesson.id);
        }
      });
    });
  }

  return { errors, warnings };
}

function checkExercise(
  ex: Exercise,
  file: string,
  error: (rule: ContentRule, file: string, message: string, id?: string) => void,
  languages: PairLanguages,
) {
  const { source, target } = languages;
  switch (ex.type) {
    case 'selectMeaning': {
      const lang = languages[answerSide(ex.direction)];
      const unique = new Set(ex.choices.map((c) => normalizeAnswer(c, lang)));
      if (ex.choices.length < 3 || ex.choices.length > 4) error('choices', file, 'needs 3–4 choices', ex.id);
      else if (unique.size !== ex.choices.length) error('choices', file, 'choices must be different', ex.id);
      else if (ex.answerIndex >= ex.choices.length) error('choices', file, 'answerIndex is out of range', ex.id);
      return;
    }
    case 'matchPairs':
      if (ex.pairs.length < 4 || ex.pairs.length > 5) error('pairs', file, 'needs 4–5 pairs', ex.id);
      return;
    case 'wordBank':
    case 'listenTap': {
      const lang = ex.type === 'listenTap' ? target : languages[answerSide(ex.direction)];
      const answerWords = new Set(wordsOf(ex.answer, lang));
      if (ex.distractors.length < 2 || ex.distractors.length > 4) error('distractors', file, 'needs 2–4 distractors', ex.id);
      else if (ex.distractors.some((d) => answerWords.has(normalizeAnswer(d, lang)))) {
        error('distractors', file, 'a distractor is also a word of the answer', ex.id);
      }
      return;
    }
    case 'reading': {
      if (ex.paragraphs.length === 0) error('reading', file, 'needs at least one paragraph', ex.id);
      if (ex.questions.length < 1 || ex.questions.length > 4) error('reading', file, 'needs 1–4 questions', ex.id);
      ex.questions.forEach((q, i) => {
        const unique = new Set(q.choices.map((c) => normalizeAnswer(c, source)));
        if (q.choices.length < 3 || q.choices.length > 4) error('choices', file, `question ${i + 1} needs 3–4 choices`, ex.id);
        else if (unique.size !== q.choices.length) error('choices', file, `question ${i + 1}: choices must be different`, ex.id);
        else if (q.answerIndex >= q.choices.length) error('choices', file, `question ${i + 1}: answerIndex is out of range`, ex.id);
      });
      return;
    }
    case 'dialogue': {
      const unique = new Set(ex.choices.map((c) => normalizeAnswer(c, target)));
      if (ex.lines.length === 0) error('dialogue', file, 'needs at least one line', ex.id);
      if (ex.choices.length < 3 || ex.choices.length > 4) error('choices', file, 'needs 3–4 choices', ex.id);
      else if (unique.size !== ex.choices.length) error('choices', file, 'choices must be different', ex.id);
      else if (ex.answerIndex >= ex.choices.length) error('choices', file, 'answerIndex is out of range', ex.id);
      return;
    }
    case 'fillBlank': {
      if (ex.sentence.split('___').length !== 2) error('blank', file, 'the sentence needs exactly one "___"', ex.id);
      if (ex.answers.length === 0) error('answers', file, 'needs at least one accepted answer', ex.id);
      if (ex.choices) {
        const unique = new Set(ex.choices.map((c) => normalizeAnswer(c, target)));
        if (ex.choices.length < 3 || ex.choices.length > 4) error('choices', file, 'needs 3–4 choices', ex.id);
        else if (unique.size !== ex.choices.length) error('choices', file, 'choices must be different', ex.id);
        else if (!ex.answers[0] || !unique.has(normalizeAnswer(ex.answers[0], target))) {
          error('choices', file, 'the choices must include the answer', ex.id);
        }
      }
      return;
    }
    case 'typeAnswer': {
      const normalized = ex.answers.map((a) => normalizeAnswer(a, languages[answerSide(ex.direction)]));
      if (ex.answers.length === 0) error('answers', file, 'needs at least one accepted answer', ex.id);
      else if (new Set(normalized).size !== normalized.length) {
        error('answers', file, 'two accepted answers are the same after normalization (SPEC §6.3)', ex.id);
      }
      return;
    }
  }
}
