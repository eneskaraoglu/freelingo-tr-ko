import { createEmptyCard, fsrs, State, type Card, type Grade } from 'ts-fsrs';

import type { ItemMemory, MemoryState, Rating } from '../types';

// The only module that talks to ts-fsrs (SPEC §5.1). Everything else in the
// app works with ItemMemory and plain ISO strings.

export const SRS_PARAMETERS = {
  request_retention: 0.9,
  maximum_interval: 365,
  enable_fuzz: true,
  enable_short_term: false,
} as const;

const scheduler = fsrs(SRS_PARAMETERS);
const DAY_MS = 24 * 60 * 60 * 1000;

const STATE_TO_FSRS: Record<MemoryState, State> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};
const STATE_FROM_FSRS: Record<State, MemoryState> = {
  [State.New]: 'new',
  [State.Learning]: 'learning',
  [State.Review]: 'review',
  [State.Relearning]: 'relearning',
};

function toCard(m: ItemMemory): Card {
  const scheduledDays = m.lastReview
    ? Math.max(0, Math.round((Date.parse(m.due) - Date.parse(m.lastReview)) / DAY_MS))
    : 0;
  return {
    due: new Date(m.due),
    stability: m.stability,
    difficulty: m.difficulty,
    elapsed_days: 0, // deprecated in ts-fsrs; it uses last_review instead
    scheduled_days: scheduledDays,
    learning_steps: 0, // short-term steps are off (SPEC §5.2)
    reps: m.reps,
    lapses: m.lapses,
    state: STATE_TO_FSRS[m.state],
    last_review: m.lastReview ? new Date(m.lastReview) : undefined,
  };
}

function fromCard(itemId: string, c: Card): ItemMemory {
  return {
    itemId,
    state: STATE_FROM_FSRS[c.state],
    difficulty: c.difficulty,
    stability: c.stability,
    due: c.due.toISOString(),
    lastReview: c.last_review ? c.last_review.toISOString() : null,
    reps: c.reps,
    lapses: c.lapses,
  };
}

export function initMemory(itemId: string, now: string): ItemMemory {
  return fromCard(itemId, createEmptyCard(new Date(now)));
}

export function applyRating(memory: ItemMemory, rating: Rating, now: string): ItemMemory {
  const { card } = scheduler.next(toCard(memory), new Date(now), rating as Grade);
  // ts-fsrs applies fuzz after its maximum_interval cap, so intervals can
  // reach 366–367 days. Enforce SPEC §5.2's limit here.
  const latestDue = Date.parse(now) + SRS_PARAMETERS.maximum_interval * DAY_MS;
  if (card.due.getTime() > latestDue) card.due = new Date(latestDue);
  return fromCard(memory.itemId, card);
}

// Probability (0–1) that the learner still remembers the item at `now`.
export function retrievability(memory: ItemMemory, now: string): number {
  if (!memory.lastReview) return 0;
  return scheduler.get_retrievability(toCard(memory), new Date(now), false);
}

export function isDue(memory: ItemMemory, at: string): boolean {
  return Date.parse(memory.due) <= Date.parse(at);
}
