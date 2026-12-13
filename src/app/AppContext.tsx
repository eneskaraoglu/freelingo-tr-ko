import { createContext, useContext } from 'react';

import type { Course } from '../core/content/buildCourse';
import type { Profile } from '../core/types';
import type { Db } from '../data/db';

export type AppState = {
  db: Db;
  course: Course;
  profile: Profile | null;
  setProfile: (profile: Profile | null) => void; // null after "reset progress"
  // Injected so tests control time; screens never call Date directly.
  now: () => Date;
  // "Can't listen now" pauses listening exercises until this time (epoch ms).
  // Kept in memory only (SPEC §8.9).
  listeningPausedUntil: number;
  pauseListening: (untilMs: number) => void;
  // "Can't speak now" does the same for speaking exercises (SPEC §6.9).
  speakingPausedUntil: number;
  pauseSpeaking: (untilMs: number) => void;
  // Streak freezes applied when the app opened (SPEC §7.5); 0 if none.
  freezesUsedOnOpen: number;
};

export const AppContext = createContext<AppState | null>(null);

export function useApp(): AppState {
  const state = useContext(AppContext);
  if (!state) throw new Error('useApp must be used inside <AppRoot>');
  return state;
}

// For screens that are only reachable after onboarding.
export function useProfile(): Profile {
  const { profile } = useApp();
  if (!profile) throw new Error('No profile yet: this screen is shown only after onboarding');
  return profile;
}
