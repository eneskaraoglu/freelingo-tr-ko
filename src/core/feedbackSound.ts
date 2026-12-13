import type { GradeOutcome } from './grading/types';

// Which sound effect an answer gets (SPEC §6.5, §8.8). A self-check
// (speaking) gets none: the learner just heard the model sentence.
export type FeedbackSound = 'correct' | 'correctSoft' | 'wrong';

export function soundFor(outcome: GradeOutcome): FeedbackSound | null {
  if (outcome.selfCheck) return null;
  if (outcome.result === 'wrong') return 'wrong';
  if (outcome.result === 'correctWithTypo' || outcome.usedHint) return 'correctSoft';
  return 'correct';
}
