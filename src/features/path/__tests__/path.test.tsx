/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { upsertDailyActivity } from '../../../data/dailyActivityRepo';
import { recordLessonCompletion } from '../../../data/lessonProgressRepo';
import { upsertMemory } from '../../../data/memoryRepo';

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-17T09:00:00.000Z',
  dailyGoal: 2,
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

describe('PathScreen (SPEC §8.3)', () => {
  it('shows the section with its CEFR label and progress, and the unit', async () => {
    await renderApp({ profile });
    expect(await screen.findByText('Başlangıç')).toBeOnTheScreen();
    expect(screen.getByText('Pre-A1 · 0/1 ünite')).toBeOnTheScreen();
    expect(screen.getByText('Merhaba!')).toBeOnTheScreen();
    expect(screen.getByText('Selam verebilirim.')).toBeOnTheScreen();
  });

  it('marks the first lesson current and the next one locked', async () => {
    await renderApp({ profile });
    expect(await screen.findByRole('button', { name: 'Ders 1, şimdi' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ders 2, kilitli' })).toBeOnTheScreen();
  });

  it('explains what unlocks a locked lesson', async () => {
    await renderApp({ profile });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 2, kilitli' }));
    expect(await screen.findByText('Önceki dersi bitirince açılır.')).toBeOnTheScreen();
  });

  it('opens the lesson player for the current lesson', async () => {
    await renderApp({ profile });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
    expect(await screen.findByTestId('lesson-screen')).toBeOnTheScreen();
  });

  it('reflects completed lessons, due reviews and today’s sessions from storage', async () => {
    const { db } = await renderApp({ profile, prepare: async (database) => {
      await recordLessonCompletion(database, 'en-tr.u01.l01', 0.9, '2026-10-17T10:00:00.000Z');
      await upsertMemory(database, {
        itemId: 'item.hello',
        state: 'review',
        difficulty: 5,
        stability: 1,
        due: '2026-10-18T08:00:00.000Z',
        lastReview: '2026-10-17T10:00:00.000Z',
        reps: 1,
        lapses: 0,
      });
      await upsertDailyActivity(database, {
        date: '2026-10-18',
        xp: 10,
        lessonsCompleted: 1,
        reviewsCompleted: 0,
        goalMet: false,
        freezeUsed: false,
      });
    } });
    expect(db).toBeDefined();

    expect(await screen.findByRole('button', { name: 'Ders 1, tamamlandı' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ders 2, şimdi' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Tekrar et, 1 kelime' })).toBeOnTheScreen();
    expect(screen.getByText('Bugün 1/2 oturum')).toBeOnTheScreen();
  });

  it('keeps the review button enabled when nothing is due', async () => {
    await renderApp({ profile });
    const review = await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' });
    expect(review).toBeEnabled();
  });

  it('folds every section except the one with the current lesson; a tap opens or closes it', async () => {
    const files = validCourse();
    files.course.sections.push({ id: 'en-tr.s2', order: 2, cefr: 'A1', title: 'Temel 1', unitFiles: ['u02.json'] });
    files.units['u02.json'] = {
      id: 'en-tr.u02',
      sectionId: 'en-tr.s2',
      order: 1,
      title: 'Evim',
      canDo: 'Evimi anlatabilirim.',
      guidebook: '',
      lessons: [{ id: 'en-tr.u02.l01', order: 1, kind: 'learn', newItemIds: [], exercises: [files.units['u01.json']!.lessons[0]!.exercises[0]!] }],
    };
    await renderApp({
      profile,
      course: buildCourse(files),
      prepare: async (db) => {
        await recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-17T08:00:00.000Z');
        await recordLessonCompletion(db, 'en-tr.u01.l02', 1, '2026-10-17T08:30:00.000Z');
      },
    });
    expect(await screen.findByRole('button', { name: 'Ders 1, şimdi' })).toBeOnTheScreen();
    expect(screen.getByText('Evim')).toBeOnTheScreen();
    expect(screen.queryByText('Merhaba!')).toBeNull();
    expect(screen.getByText('Pre-A1 · 1/1 ünite')).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Başlangıç, bölümü aç' }));
    expect(await screen.findByText('Merhaba!')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Başlangıç, bölümü kapat' }));
    expect(screen.queryByText('Merhaba!')).toBeNull();
  });
});

describe('PathScreen: finding the current lesson (SPEC §8.3, Phase 12 R0)', () => {
  it('shows where the learner left off and opens that lesson from the card', async () => {
    await renderApp({
      profile,
      prepare: (db) => recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-17T08:00:00.000Z'),
    });
    expect(await screen.findByText('Kaldığın yer: Merhaba! · Ders 2')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Devam et: Merhaba!, Ders 2' }));
    expect(await screen.findByTestId('lesson-screen')).toBeOnTheScreen();
  });

  it('hides the card once the course is finished', async () => {
    await renderApp({
      profile,
      prepare: async (db) => {
        await recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-17T08:00:00.000Z');
        await recordLessonCompletion(db, 'en-tr.u01.l02', 1, '2026-10-17T08:30:00.000Z');
      },
    });
    expect(await screen.findByText('Başlangıç')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Devam et/ })).toBeNull();
    expect(screen.queryByText(/^Kaldığın yer/)).toBeNull();
  });

  it('folds a finished unit to one row until it is tapped; the unit in progress stays open', async () => {
    const files = validCourse();
    files.course.sections.push({ id: 'en-tr.s2', order: 2, cefr: 'A1', title: 'Temel 1', unitFiles: ['u02.json'] });
    files.units['u02.json'] = {
      id: 'en-tr.u02',
      sectionId: 'en-tr.s2',
      order: 1,
      title: 'Evim',
      canDo: 'Evimi anlatabilirim.',
      guidebook: '',
      lessons: [{ id: 'en-tr.u02.l01', order: 1, kind: 'learn', newItemIds: [], exercises: [files.units['u01.json']!.lessons[0]!.exercises[0]!] }],
    };
    await renderApp({
      profile,
      course: buildCourse(files),
      prepare: async (db) => {
        await recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-17T08:00:00.000Z');
        await recordLessonCompletion(db, 'en-tr.u01.l02', 1, '2026-10-17T08:30:00.000Z');
      },
    });
    // The unit in progress shows its lessons straight away.
    expect(await screen.findByRole('button', { name: 'Ders 1, şimdi' })).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Başlangıç, bölümü aç' }));
    expect(await screen.findByText('Merhaba!')).toBeOnTheScreen();
    expect(screen.getByText('✓ 2 ders tamamlandı')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Ders 1, tamamlandı' })).toBeNull();
    // The guidebook stays reachable from the folded row (SPEC §8.7).
    expect(screen.getByRole('button', { name: 'Rehber: Merhaba!' })).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Merhaba!, üniteyi aç' }));
    expect(await screen.findByRole('button', { name: 'Ders 1, tamamlandı' })).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Merhaba!, üniteyi kapat' }));
    expect(screen.queryByRole('button', { name: 'Ders 1, tamamlandı' })).toBeNull();
  });
});
