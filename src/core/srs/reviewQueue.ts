import type { ItemMemory } from '../types';
import { retrievability } from './scheduler';

// SPEC §5.5. There is no daily cap (owner, 2026-10-30; §10 "any practice
// limit – Never"): after a long break the most at-risk words come first,
// one session of 12 at a time, for as many sessions as the learner wants.
export const REVIEW_SESSION_SIZE = 12;
export const PRODUCTION_STABILITY_DAYS = 7;

export function buildReviewQueue(memories: ItemMemory[], options: { now: string; endOfDay: string }): ItemMemory[] {
  const endOfDay = Date.parse(options.endOfDay);

  return memories
    .filter((m) => m.state !== 'new' && Date.parse(m.due) <= endOfDay)
    .map((m) => ({ m, r: retrievability(m, options.now) }))
    .sort((a, b) => a.r - b.r || a.m.itemId.localeCompare(b.m.itemId))
    .slice(0, REVIEW_SESSION_SIZE)
    .map(({ m }) => m);
}

export function exerciseKindFor(memory: ItemMemory): 'recognition' | 'production' {
  return memory.stability < PRODUCTION_STABILITY_DAYS ? 'recognition' : 'production';
}
