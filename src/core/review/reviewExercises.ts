import type { Direction } from '../content/direction';
import type { Course, CourseExercise } from '../content/buildCourse';
import type { ContentItem } from '../content/schema';
import { seededShuffle } from '../shuffle';
import { exerciseKindFor } from '../srs/reviewQueue';
import type { ItemMemory } from '../types';

// Picks one exercise per due word for a review session (SPEC §5.5, §6.8).
// Authored exercises are preferred when they target the word and only use
// words the learner already knows; otherwise one is generated from the
// word's own data. Authored matchPairs is never used here: it would also
// rate words that are not due.
//
// Options (Phase 12 R6), off by default so lessons and the jump test keep
// the plain behaviour:
// - groupPairs: four or more recognition words without an authored
//   exercise become one generated matchPairs built only from those words;
// - listening: a generated listenTap on every other repetition.
const AUTHORED_TYPES = {
  recognition: ['selectMeaning', 'listenTap', 'dialogue'],
  production: ['typeAnswer', 'wordBank', 'fillBlank'],
} as const;

const REVIEW_LESSON_ID = 'review';
const PAIRS_MIN = 4;
const PAIRS_MAX = 5;

export type ReviewExerciseOptions = { groupPairs?: boolean; listening?: boolean };

type Slot = { memory: ItemMemory; exercise: CourseExercise | null; pairable: boolean };

export function buildReviewExercises(
  course: Course,
  queue: readonly ItemMemory[],
  learnedItemIds: ReadonlySet<string>,
  options: ReviewExerciseOptions = {},
): CourseExercise[] {
  const claimed = new Set<string>(); // authored exercises already given to an earlier word

  // 1. Authored exercises first; note which recognition words have none.
  const slots: Slot[] = queue.map((memory) => {
    const kind = exerciseKindFor(memory);
    const types: readonly string[] = AUTHORED_TYPES[kind];
    const authored = [...course.exercises.values()].find(
      (e) =>
        !claimed.has(e.id) &&
        types.includes(e.type) &&
        e.targetItemIds.includes(memory.itemId) &&
        e.itemIds.every((id) => learnedItemIds.has(id)),
    );
    if (authored) claimed.add(authored.id);
    return { memory, exercise: authored ?? null, pairable: !authored && kind === 'recognition' };
  });

  // 2. Group pairable words into matchPairs (4–5 each; a remainder of 1
  //    joins the last group, 2–3 stay single).
  const pairs = new Map<Slot, CourseExercise>(); // first slot of a group → exercise
  const grouped = new Set<Slot>();
  if (options.groupPairs) {
    const candidates = slots.filter((s) => s.pairable && course.items.has(s.memory.itemId));
    for (const group of groupsOf(candidates)) {
      const exercise = generatedPairs(course, group.map((s) => s.memory.itemId));
      if (!exercise) continue;
      pairs.set(group[0]!, exercise);
      for (const s of group) grouped.add(s);
    }
  }

  // 3. Fill the rest with generated single-word exercises, in queue order.
  const chosen: CourseExercise[] = [];
  const used = new Set<string>();
  for (const slot of slots) {
    const exercise = pairs.get(slot) ?? (grouped.has(slot) ? null : slot.exercise ?? generatedFor(course, slot.memory, learnedItemIds, options));
    if (exercise && !used.has(exercise.id)) {
      used.add(exercise.id);
      chosen.push(exercise);
    }
  }
  return chosen;
}

function groupsOf<T>(list: T[]): T[][] {
  const groups: T[][] = [];
  let rest = list;
  while (rest.length >= PAIRS_MIN) {
    const size = rest.length === PAIRS_MAX || rest.length === PAIRS_MIN + PAIRS_MAX ? PAIRS_MAX : PAIRS_MIN;
    const take = rest.length - size === 1 ? size + 1 : size;
    groups.push(rest.slice(0, Math.min(take, PAIRS_MAX)));
    rest = rest.slice(Math.min(take, PAIRS_MAX));
  }
  return groups;
}

function generatedFor(
  course: Course,
  memory: ItemMemory,
  learnedItemIds: ReadonlySet<string>,
  options: ReviewExerciseOptions,
): CourseExercise | null {
  if (exerciseKindFor(memory) === 'production') {
    const choice = course.languages.target.needsOwnKeyboard ? generatedChoice(course, memory.itemId, 'toTarget') : null;
    return choice ?? generatedTyping(course, memory.itemId);
  }
  if (options.listening && memory.reps % 2 === 1) {
    const listen = generatedListen(course, memory.itemId, learnedItemIds);
    if (listen) return listen;
  }
  return generatedChoice(course, memory.itemId, memory.lapses > 0 ? 'toTarget' : 'toSource') ?? generatedTyping(course, memory.itemId);
}

// Two words a learner cannot tell apart in one exercise: written the same
// (차 "cha" / 차 "çay") or meaning the same (아빠 / 아버지, "baba").
const sameTextOrMeaning = (a: ContentItem, b: ContentItem): boolean =>
  a.text === b.text || a.translations.some((t) => b.translations.includes(t));

// A letter alone is never asked by ear: some sound the same (애 / 에).
const isLetter = (item: ContentItem): boolean => item.pos === 'letter';

// Words of the other learned items, ranked: same part of speech first.
function rankedOthers(course: Course, itemId: string) {
  const item = course.items.get(itemId)!;
  const others = [...course.items.values()].filter((i) => i.id !== itemId && !sameTextOrMeaning(i, item));
  return [
    ...seededShuffle(others.filter((i) => i.pos === item.pos), itemId),
    ...seededShuffle(others.filter((i) => i.pos !== item.pos), itemId),
  ];
}

// Word → pick its meaning among 3 choices. en-tr shows the English word and
// Turkish choices; tr-en the other way round (for words with lapses).
function generatedChoice(course: Course, itemId: string, direction: Direction): CourseExercise | null {
  const item = course.items.get(itemId);
  if (!item) return null;
  const shown = (i: typeof item) => (direction === 'toSource' ? i.translations[0]! : i.text);
  const prompt = direction === 'toSource' ? item.text : item.translations[0]!;
  const answer = shown(item);
  const distractors = [...new Set(rankedOthers(course, itemId).map(shown).filter((s) => s !== answer))].slice(0, 2);
  if (distractors.length < 2) return null;
  return {
    id: `review.${itemId}.recognition`,
    lessonId: REVIEW_LESSON_ID,
    type: 'selectMeaning',
    itemIds: [itemId],
    targetItemIds: [itemId],
    direction,
    prompt,
    choices: [answer, ...distractors],
    answerIndex: 0, // the screen shuffles the order
  };
}

// Hear the word, build it from tiles; distractor tiles are other learned words.
function generatedListen(course: Course, itemId: string, learnedItemIds: ReadonlySet<string>): CourseExercise | null {
  const item = course.items.get(itemId);
  if (!item || isLetter(item)) return null;
  const answerWords = new Set(item.text.toLowerCase().split(/\s+/));
  const distractors = [
    ...new Set(
      rankedOthers(course, itemId)
        .filter((i) => learnedItemIds.has(i.id) && !isLetter(i))
        .flatMap((i) => i.text.split(/\s+/))
        .filter((w) => !answerWords.has(w.toLowerCase())),
    ),
  ].slice(0, 3);
  if (distractors.length < 2) return null;
  return {
    id: `review.${itemId}.listen`,
    lessonId: REVIEW_LESSON_ID,
    type: 'listenTap',
    itemIds: [itemId],
    targetItemIds: [itemId],
    answer: item.text,
    distractors,
    slowAudio: true,
  };
}

// Match each English word with its Turkish meaning; only due words, so
// only due words are rated (SPEC §5.5).
function generatedPairs(course: Course, itemIds: string[]): CourseExercise | null {
  const items = itemIds.map((id) => course.items.get(id)!);
  if (items.some((a, i) => items.slice(i + 1).some((b) => sameTextOrMeaning(a, b)))) return null; // not matchable
  return {
    id: `review.pairs.${itemIds.join('+')}`,
    lessonId: REVIEW_LESSON_ID,
    type: 'matchPairs',
    itemIds,
    targetItemIds: itemIds,
    pairs: items.map((i) => ({ itemId: i.id, target: i.text, source: i.translations[0]! })),
  };
}

// Turkish meaning → type the English word.
function generatedTyping(course: Course, itemId: string): CourseExercise | null {
  const item = course.items.get(itemId);
  if (!item) return null;
  return {
    id: `review.${itemId}.production`,
    lessonId: REVIEW_LESSON_ID,
    type: 'typeAnswer',
    itemIds: [itemId],
    targetItemIds: [itemId],
    direction: 'toTarget',
    prompt: item.translations[0]!,
    answers: [item.text],
  };
}
