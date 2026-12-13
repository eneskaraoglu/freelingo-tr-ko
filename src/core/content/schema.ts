import { z } from 'zod';

import { DIRECTIONS } from './direction';

// Single source of truth for the content format (SPEC §9.2). Counts and
// cross-references are checked in validate.ts so each problem gets its own
// rule name.

const Id = z.string().min(1);
const Text = z.string().min(1);
const Cefr = z.enum(['preA1', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const Direction = z.enum(DIRECTIONS);
const Order = z.number().int().positive();
// ISO 639 code with a profile in src/lang (checked in validate.ts, rule 13).
const LangCode = z.string().regex(/^[a-z]{2,3}$/);

// `authors` are credited in Settings → Hakkında (CC BY; docs/CONTENT_SOURCES.md).
const Source = z.strictObject({ dataset: Text, ref: z.string().optional(), license: Text, authors: z.array(Text).optional() });

const SectionSchema = z.strictObject({
  id: Id,
  order: Order,
  cefr: Cefr,
  title: Text,
  unitFiles: z.array(z.string().regex(/^u\d+\.json$/)),
});

export const CourseFileSchema = z.strictObject({
  id: Id,
  sourceLang: LangCode,
  targetLang: LangCode,
  title: Text,
  contentVersion: z.number().int().positive(),
  sections: z.array(SectionSchema).min(1),
  // Reference sheets (SPEC §8.12, §9.5), optional so older fixtures stay valid.
  sheetFiles: z.array(z.string().regex(/^[a-z0-9-]+\.json$/)).optional(),
});

const ItemSchema = z.strictObject({
  id: Id,
  text: Text,
  translations: z.array(Text).min(1),
  // Other accepted target-language spellings, e.g. UK "colour" for "color" (SPEC §6.3).
  variants: z.array(Text).optional(),
  // Inflected forms of the word ("Hund", "Hunde", "den Hund"), for hints and
  // the "is this another real word" typo check.
  forms: z.array(Text).optional(),
  // Word details of the target language (German gender, plural, conjugation…),
  // checked against the target profile's lexSchema (validate.ts, rule 14).
  lex: z.record(z.string(), z.unknown()).optional(),
  pos: z.string().optional(),
  cefr: Cefr,
  note: z.string().optional(),
  source: Source.optional(),
});

export const ItemsFileSchema = z.strictObject({ items: z.array(ItemSchema) });

const exerciseBase = {
  id: Id,
  itemIds: z.array(Id),
  targetItemIds: z.array(Id),
  note: z.string().optional(),
  source: Source.optional(),
};

const SelectMeaning = z.strictObject({
  ...exerciseBase,
  type: z.literal('selectMeaning'),
  direction: Direction,
  prompt: Text,
  choices: z.array(Text),
  answerIndex: z.number().int().nonnegative(),
});

const MatchPairs = z.strictObject({
  ...exerciseBase,
  type: z.literal('matchPairs'),
  pairs: z.array(z.strictObject({ itemId: Id, target: Text, source: Text })),
});

const WordBank = z.strictObject({
  ...exerciseBase,
  type: z.literal('wordBank'),
  direction: Direction,
  prompt: Text,
  answer: Text,
  distractors: z.array(Text),
});

const ListenTap = z.strictObject({
  ...exerciseBase,
  type: z.literal('listenTap'),
  answer: Text,
  distractors: z.array(Text),
  slowAudio: z.boolean(),
});

const TypeAnswer = z.strictObject({
  ...exerciseBase,
  type: z.literal('typeAnswer'),
  direction: Direction,
  prompt: Text,
  answers: z.array(Text),
});

// Say a target-language sentence aloud, hear the model, rate yourself (SPEC §6.9).
const Speak = z.strictObject({
  ...exerciseBase,
  type: z.literal('speak'),
  text: Text,
  translation: z.string().optional(), // source-language meaning shown under the sentence
});

// Fill in the blank (SPEC §6.10): a target-language sentence with one "___". With
// `choices` the learner picks a word, otherwise types it (graded like
// typeAnswer). `answers` are the accepted words for the blank, first canonical.
const FillBlank = z.strictObject({
  ...exerciseBase,
  type: z.literal('fillBlank'),
  sentence: Text,
  translation: z.string().optional(),
  choices: z.array(Text).optional(),
  answers: z.array(Text),
});

// Dialogue (SPEC §6.11): a short target-language conversation; the learner picks the
// next line from `choices`.
const Dialogue = z.strictObject({
  ...exerciseBase,
  type: z.literal('dialogue'),
  lines: z.array(z.strictObject({ speaker: z.enum(['a', 'b']), text: Text, translation: z.string().optional() })),
  choices: z.array(Text),
  answerIndex: z.number().int().nonnegative(),
});

// Reading (SPEC §6.12): a short target-language text with optional source-language text per
// paragraph, and 1–4 multiple-choice comprehension questions.
const Reading = z.strictObject({
  ...exerciseBase,
  type: z.literal('reading'),
  title: Text,
  paragraphs: z.array(z.strictObject({ text: Text, translation: z.string().optional() })),
  questions: z.array(z.strictObject({ prompt: Text, choices: z.array(Text), answerIndex: z.number().int().nonnegative() })),
});

export const ExerciseSchema = z.discriminatedUnion('type', [
  SelectMeaning,
  MatchPairs,
  WordBank,
  ListenTap,
  TypeAnswer,
  Speak,
  FillBlank,
  Dialogue,
  Reading,
]);

const LessonSchema = z.strictObject({
  id: Id,
  order: Order,
  // sectionReview: the last lesson of a section, mixing all its units.
  kind: z.enum(['learn', 'unitReview', 'sectionReview']),
  newItemIds: z.array(Id),
  exercises: z.array(ExerciseSchema).min(1),
});

export const UnitFileSchema = z.strictObject({
  id: Id,
  sectionId: Id,
  order: Order,
  title: Text,
  canDo: Text,
  guidebook: z.string(),
  lessons: z.array(LessonSchema).min(1),
});

// Reference sheets (SPEC §9.5): a table of grouped rows plus an optional
// drill description that the app turns into exercises at runtime.
const Column = z.number().int().nonnegative();
const SheetRow = z.strictObject({
  cells: z.array(z.string()).min(1), // == columns.length (rule 12); "a / b" lists alternatives
  itemId: Id.optional(),
  example: z.strictObject({ target: Text, source: Text }).optional(),
});
const SheetGroup = z.strictObject({ title: Text, note: z.string().optional(), rows: z.array(SheetRow).min(1) });
const DrillKind = z.discriminatedUnion('type', [
  // "{0} – {1} – {2}" with the answer columns blanked, e.g. "go – ___ – gone".
  z.strictObject({ type: z.literal('blank'), pattern: Text, answerColumns: z.array(Column).min(1), translationColumn: Column.optional() }),
  // Target-language cell → choose its meaning among other rows' answer cells.
  z.strictObject({ type: z.literal('meaning'), promptColumn: Column, answerColumn: Column }),
  // Source-language example → build the target-language example from tiles.
  z.strictObject({ type: z.literal('sentence') }),
]);
export const SheetFileSchema = z.strictObject({
  id: Id,
  order: Order,
  title: Text,
  intro: z.string(), // same limited Markdown as guidebooks (rule 10)
  columns: z.array(Text).min(2),
  groups: z.array(SheetGroup).min(1),
  drill: z.strictObject({ kinds: z.array(DrillKind).min(1) }).optional(),
  relatedUnitIds: z.array(Id).optional(),
});

export type CourseFile = z.infer<typeof CourseFileSchema>;
export type ItemsFile = z.infer<typeof ItemsFileSchema>;
export type ContentItem = z.infer<typeof ItemSchema>;
export type UnitFile = z.infer<typeof UnitFileSchema>;
export type SheetFile = z.infer<typeof SheetFileSchema>;
export type SheetDrillKind = NonNullable<SheetFile['drill']>['kinds'][number];
export type LessonFile = z.infer<typeof LessonSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;
export type ExerciseType = Exercise['type'];

// All files of one course folder, as read from disk or the app bundle.
// Unit files are keyed by file name, e.g. "u01.json".
// Sheet files are keyed by file name too, e.g. "irregular-verbs.json".
export type CourseFiles = { course: CourseFile; items: ItemsFile; units: Record<string, UnitFile>; sheets?: Record<string, SheetFile> };
export type RawCourseFiles = { course: unknown; items: unknown; units: Record<string, unknown>; sheets?: Record<string, unknown> };
