/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse, validSheet } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { getDailyActivity } from '../../../data/dailyActivityRepo';
import { listMemories } from '../../../data/memoryRepo';

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-17T09:00:00.000Z',
  dailyGoal: 1,
  startingPoint: 'new',
  reminderEnabled: false,
  reminderTime: null,
  freezesHeld: 1,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: false,
  reminderAsked: true,
  theme: 'system',
};

// The fixture sheet: 4 rows, a "meaning" drill (English word → Turkish choice).
function courseWithSheet() {
  const files = validCourse();
  files.course.sheetFiles = ['greetings.json'];
  files.sheets = { 'greetings.json': validSheet() };
  return buildCourse(files);
}

async function openSheet() {
  const app = await renderApp({ profile, course: courseWithSheet() });
  fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Kaynak: Selamlaşma' }));
  await screen.findByTestId('sheet-screen');
  return app;
}

// Answers whatever is on screen until the results appear.
async function playThrough() {
  const over = () => screen.queryByText('Kaydediliyor…') || screen.queryByText('Alıştırma tamamlandı!');
  for (let step = 0; step < 12 && !over(); step++) {
    if (!screen.queryByRole('button', { name: 'Kontrol et' })) {
      await new Promise((r) => setTimeout(r, 20));
      continue;
    }
    const radio = screen.queryAllByRole('radio')[0];
    const tile = screen.queryAllByRole('button', { name: /, ekle$/ })[0];
    const input = screen.queryByLabelText('Cevabını yaz');
    if (radio) fireEvent.press(radio);
    else if (tile) fireEvent.press(tile);
    else if (input) fireEvent.changeText(input, 'x');
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    await new Promise((r) => setTimeout(r, 0));
  }
  await screen.findByText('Alıştırma tamamlandı!');
}

describe('"Pratik yap" on a sheet (SPEC §8.12, Phase 12 K4)', () => {
  it('runs a drill, gives XP, counts as a session and leaves word memory untouched', async () => {
    const { db } = await openSheet();
    fireEvent.press(screen.getByRole('button', { name: 'Pratik yap: Selamlaşma' }));
    expect(await screen.findByTestId('sheet-practice-screen')).toBeOnTheScreen();
    expect(await screen.findByLabelText('İlerleme: 0/4')).toBeOnTheScreen();
    await playThrough();
    expect(screen.getByText(/10 alıştırma \+ \d doğruluk bonusu/)).toBeOnTheScreen();
    expect(screen.getByText('Yeni kelime: 0')).toBeOnTheScreen();
    expect(await listMemories(db)).toEqual([]);
    expect((await getDailyActivity(db, '2026-10-18'))?.reviewsCompleted).toBe(1);

    // "Devam" returns to the sheet page.
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    expect(await screen.findByTestId('sheet-screen')).toBeOnTheScreen();
  });

  it('shows no practice button on a sheet without a drill', async () => {
    const files = validCourse();
    files.course.sheetFiles = ['greetings.json'];
    files.sheets = { 'greetings.json': { ...validSheet(), drill: undefined } };
    await renderApp({ profile, course: buildCourse(files) });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynak: Selamlaşma' }));
    await screen.findByTestId('sheet-screen');
    expect(screen.queryByRole('button', { name: /Pratik yap/ })).toBeNull();
  });
});
