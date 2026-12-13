// Learner-state types (SPEC §3.2). Pure data: no React, no storage.
// Times are UTC ISO strings; `date` fields are local `YYYY-MM-DD`.

export type DailyGoal = 1 | 2 | 3;
export type SpeechRate = 'normal' | 'slow';
export type StartingPoint = 'new' | 'basics'; // SPEC §4.3

// Light, dark or follow the phone (SPEC §8.10).
export type ThemeChoice = 'system' | 'light' | 'dark';

export type Profile = {
  courseId: string;
  createdAt: string;
  dailyGoal: DailyGoal;
  startingPoint: StartingPoint;
  reminderEnabled: boolean;
  reminderTime: string | null; // local "HH:MM"
  freezesHeld: number; // 0–2 (SPEC §7.5)
  showStreak: boolean; // SPEC §7.7
  speechRate: SpeechRate; // SPEC §8.8
  soundEffects: boolean; // SPEC §8.8
  reminderAsked: boolean; // reminder question shown after the first lesson (SPEC §8.6)
  theme: ThemeChoice; // SPEC §8.10
};

export type MemoryState = 'new' | 'learning' | 'review' | 'relearning';

export type ItemMemory = {
  itemId: string;
  state: MemoryState;
  difficulty: number;
  stability: number;
  due: string;
  lastReview: string | null;
  reps: number;
  lapses: number;
};

export type Rating = 1 | 2 | 3 | 4; // Again, Hard, Good, Easy

export type ReviewLogEntry = {
  itemId: string;
  exerciseId: string;
  reviewedAt: string;
  rating: Rating;
  correct: boolean;
  usedHint: boolean;
  hadTypo: boolean;
  durationMs: number;
};

export type LessonProgress = {
  lessonId: string;
  firstCompletedAt: string;
  timesCompleted: number;
  bestAccuracy: number; // 0–1
};

export type DailyActivity = {
  date: string;
  xp: number;
  lessonsCompleted: number;
  reviewsCompleted: number;
  goalMet: boolean;
  freezeUsed: boolean;
};

export type AnswerReport = {
  exerciseId: string;
  answer: string;
  reportedAt: string;
};
