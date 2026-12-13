import type { DailyGoal, Profile, SpeechRate, StartingPoint, ThemeChoice } from '../core/types';
import { fromBool, toBool, type Db } from './db';

type Row = {
  courseId: string;
  createdAt: string;
  dailyGoal: number;
  startingPoint: string;
  reminderEnabled: number;
  reminderTime: string | null;
  freezesHeld: number;
  showStreak: number;
  speechRate: string;
  soundEffects: number;
  reminderAsked: number;
  theme: string;
};

export async function getProfile(db: Db): Promise<Profile | null> {
  const row = await db.first<Row>('SELECT * FROM profile WHERE id = 1');
  if (!row) return null;
  return {
    courseId: row.courseId,
    createdAt: row.createdAt,
    dailyGoal: row.dailyGoal as DailyGoal,
    startingPoint: row.startingPoint as StartingPoint,
    reminderEnabled: toBool(row.reminderEnabled),
    reminderTime: row.reminderTime,
    freezesHeld: row.freezesHeld,
    showStreak: toBool(row.showStreak),
    speechRate: row.speechRate as SpeechRate,
    soundEffects: toBool(row.soundEffects),
    reminderAsked: toBool(row.reminderAsked),
    theme: row.theme as ThemeChoice,
  };
}

// There is only ever one profile (no accounts, SPEC §3.4).
export async function saveProfile(db: Db, p: Profile): Promise<void> {
  await db.run(
    `INSERT OR REPLACE INTO profile
       (id, courseId, createdAt, dailyGoal, startingPoint, reminderEnabled, reminderTime,
        freezesHeld, showStreak, speechRate, soundEffects, reminderAsked, theme)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      p.courseId,
      p.createdAt,
      p.dailyGoal,
      p.startingPoint,
      fromBool(p.reminderEnabled),
      p.reminderTime,
      p.freezesHeld,
      fromBool(p.showStreak),
      p.speechRate,
      fromBool(p.soundEffects),
      fromBool(p.reminderAsked),
      p.theme,
    ],
  );
}
