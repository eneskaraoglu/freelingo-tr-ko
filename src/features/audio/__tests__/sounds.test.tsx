/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';

type FakePlayer = { source: { name: string }; play: jest.Mock };
const players = () => (globalThis as unknown as { __audioPlayers: FakePlayer[] }).__audioPlayers;
// How many times the named sound was played.
const plays = (name: string) =>
  players()
    .filter((p) => p.source.name === name)
    .reduce((n, p) => n + p.play.mock.calls.length, 0);

const profile: Profile = {
  courseId: 'en-tr',
  createdAt: '2026-10-01T09:00:00.000Z',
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

// Lesson 1 = one selectMeaning exercise.
function course() {
  const files = validCourse();
  files.units['u01.json']!.lessons[0]!.exercises = [files.units['u01.json']!.lessons[0]!.exercises[0]!];
  return buildCourse(files);
}

// Wrong first ("evet"), then right on the retry; ends on the results screen.
async function playWrongThenRight(p: Profile) {
  await renderApp({ profile: p, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  fireEvent.press(await screen.findByRole('radio', { name: 'evet' }));
  fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
  fireEvent.press(await screen.findByRole('radio', { name: 'merhaba' }));
  fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
  fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
  await screen.findByText('Ders tamamlandı!');
}

describe('sound effects (SPEC §6.5, §8.8)', () => {
  beforeEach(() => {
    for (const p of players()) p.play.mockClear();
  });

  it('plays tap, wrong, correct and finish at the right moments', async () => {
    await playWrongThenRight(profile);
    expect(plays('tap')).toBe(2);
    expect(plays('wrong')).toBe(1);
    expect(plays('correct')).toBe(1);
    expect(plays('correctSoft')).toBe(0);
    expect(plays('finish')).toBe(1);
  });

  it('stays silent when "Ses efektleri" is off', async () => {
    await playWrongThenRight({ ...profile, soundEffects: false });
    for (const name of ['tap', 'wrong', 'correct', 'correctSoft', 'finish']) expect(plays(name)).toBe(0);
  });
});
