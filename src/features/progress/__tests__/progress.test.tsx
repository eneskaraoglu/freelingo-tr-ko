/**
 * @jest-environment node
 */
import { fireEvent, screen, within } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import type { DailyActivity, ItemMemory, Profile } from '../../../core/types';
import type { Db } from '../../../data/db';
import { upsertDailyActivity } from '../../../data/dailyActivityRepo';
import { recordLessonCompletion } from '../../../data/lessonProgressRepo';
import { upsertMemory } from '../../../data/memoryRepo';
import { appendReviewLog } from '../../../data/reviewLogRepo';
import { auditScreen, uncoloredText } from '../../ui/__tests__/a11yAudit';

// SPEC §8.11. The test clock is Sunday 2026-10-18 (testApp TEST_NOW).

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-10T09:00:00.000Z',
  dailyGoal: 1,
  startingPoint: 'new',
  reminderEnabled: false,
  reminderTime: null,
  freezesHeld: 1,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: true,
  reminderAsked: true,
  theme: 'system',
};

const day = (date: string, xp: number, goalMet: boolean): DailyActivity => ({
  date,
  xp,
  lessonsCompleted: 1,
  reviewsCompleted: 0,
  goalMet,
  freezeUsed: false,
});

const memory = (itemId: string, state: ItemMemory['state']): ItemMemory => ({
  itemId,
  state,
  difficulty: 5,
  stability: 3,
  due: '2026-10-25T09:00:00.000Z',
  lastReview: '2026-10-18T08:00:00.000Z',
  reps: 2,
  lapses: 0,
});

async function someProgress(db: Db) {
  await upsertDailyActivity(db, day('2026-10-16', 20, true));
  await upsertDailyActivity(db, day('2026-10-17', 10, false));
  await upsertDailyActivity(db, day('2026-10-18', 15, true));
  await upsertMemory(db, memory('item.hello', 'review'));
  await upsertMemory(db, memory('item.yes', 'learning'));
  await recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-16T09:00:00.000Z');
}

async function openProgress(options: { p?: Profile; prepare?: (db: Db) => Promise<void>; scheme?: 'light' | 'dark' } = {}) {
  const app = await renderApp({ profile: options.p ?? profile, prepare: options.prepare ?? someProgress, scheme: options.scheme });
  fireEvent.press(await screen.findByRole('button', { name: 'İlerlemem' }));
  await screen.findByTestId('progress-screen');
  return app;
}

describe('Progress screen "İlerlemem" (SPEC §8.11)', () => {
  it('opens from the path header and goes back to the path', async () => {
    await openProgress();
    fireEvent.press(screen.getByRole('button', { name: 'Yola dön' }));
    expect(await screen.findByTestId('path-screen')).toBeOnTheScreen();
  });

  it('shows the summary cards', async () => {
    await openProgress();
    expect(await screen.findByLabelText('Toplam XP: 45')).toBeOnTheScreen();
    expect(screen.getByLabelText('Güncel seri: 3 gün')).toBeOnTheScreen();
    expect(screen.getByLabelText('En uzun seri: 3 gün')).toBeOnTheScreen();
    expect(screen.getByLabelText('Öğrenilen gün: 3')).toBeOnTheScreen();
  });

  it('hides the current streak when the learner turned the streak off (SPEC §7.7)', async () => {
    await openProgress({ p: { ...profile, showStreak: false } });
    await screen.findByLabelText('Toplam XP: 45');
    expect(screen.queryByLabelText(/Güncel seri/)).toBeNull();
  });

  it('counts words by state and by CEFR level', async () => {
    await openProgress();
    expect(await screen.findByLabelText('Öğrenildi: 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Öğreniliyor: 1')).toBeOnTheScreen();
    expect(screen.getByLabelText('Henüz başlanmadı: 2')).toBeOnTheScreen();
    expect(screen.getByText('Pre-A1: 1 / 4')).toBeOnTheScreen();
  });

  it('draws the last 7 days with a readable label per bar and the 30-day total', async () => {
    await openProgress();
    const chart = await screen.findByTestId('xp-chart');
    expect(within(chart).getAllByTestId('xp-bar')).toHaveLength(7);
    expect(within(chart).getByLabelText('Pazar: 15 XP, hedef tamam')).toBeOnTheScreen();
    expect(within(chart).getByLabelText('Cumartesi: 10 XP')).toBeOnTheScreen();
    expect(within(chart).getByLabelText('Pazartesi: 0 XP')).toBeOnTheScreen();
    expect(screen.getByText('Son 30 gün: 45 XP')).toBeOnTheScreen();
  });

  it('marks goal days with a ✓, not by colour alone (SPEC §8.9)', async () => {
    await openProgress();
    const chart = await screen.findByTestId('xp-chart');
    expect(within(chart).getAllByText('✓')).toHaveLength(2);
  });

  it('shows course progress per section and overall', async () => {
    await openProgress();
    expect(await screen.findByText('Başlangıç')).toBeOnTheScreen();
    expect(screen.getByText('0 / 1 ünite')).toBeOnTheScreen();
    expect(screen.getByText('Tamamlanan dersler: %50')).toBeOnTheScreen();
  });

  it('shows a friendly empty state before the first lesson', async () => {
    await openProgress({ prepare: async () => {} });
    expect(await screen.findByText('İlk dersini bitirince ilerlemen burada görünür.')).toBeOnTheScreen();
    expect(screen.queryByTestId('xp-chart')).toBeNull();
  });

  it('passes the accessibility and colour audits in the dark theme', async () => {
    await openProgress({ scheme: 'dark' });
    await screen.findByTestId('xp-chart');
    expect(auditScreen()).toEqual([]);
    expect(uncoloredText()).toEqual([]);
  });
});

describe('Progress screen – "Tekrar" (SPEC §8.11, Phase 12 R7)', () => {
  const entry = (itemId: string, reviewedAt: string, correct: boolean) => ({
    itemId,
    exerciseId: 'e',
    reviewedAt,
    rating: (correct ? 3 : 1) as 1 | 3,
    correct,
    usedHint: false,
    hadTypo: false,
    durationMs: 0,
  });

  it('shows answers, accuracy, words at risk and the most-lapsed words', async () => {
    await openProgress({
      prepare: async (db) => {
        await someProgress(db);
        await upsertMemory(db, { ...memory('item.yes', 'review'), lapses: 2 });
        await upsertMemory(db, { ...memory('item.no', 'review'), lastReview: '2026-09-01T08:00:00.000Z', lapses: 1 });
        await appendReviewLog(db, entry('item.hello', '2026-10-18T08:00:00.000Z', true));
        await appendReviewLog(db, entry('item.yes', '2026-10-17T08:00:00.000Z', false));
      },
    });
    expect(await screen.findByLabelText('Son 7 günde cevap: 2')).toBeOnTheScreen();
    expect(screen.getByLabelText('30 günlük doğruluk: %50')).toBeOnTheScreen();
    expect(screen.getByLabelText('Riskli kelime: 1')).toBeOnTheScreen();
    expect(screen.getByText('En çok unutulanlar')).toBeOnTheScreen();
    expect(screen.getByText('yes – evet · 2 hata')).toBeOnTheScreen();
    expect(screen.getByText('no – hayır · 1 hata')).toBeOnTheScreen();
  });

  it('stays hidden while there are no answers yet', async () => {
    await openProgress();
    expect(await screen.findByLabelText('Öğrenildi: 1')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Son 7 günde cevap/)).toBeNull();
    expect(screen.queryByText('En çok unutulanlar')).toBeNull();
  });
});
