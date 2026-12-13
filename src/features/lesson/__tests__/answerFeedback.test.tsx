/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';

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
  soundEffects: false,
  reminderAsked: true,
  theme: 'system',
};

// Lesson 1 = one selectMeaning exercise (hello → merhaba / evet / lütfen).
function course() {
  const files = validCourse();
  files.units['u01.json']!.lessons[0]!.exercises = [files.units['u01.json']!.lessons[0]!.exercises[0]!];
  return buildCourse(files);
}

describe('feedback on the choice itself (SPEC §6.5, Phase 12 S2)', () => {
  it('marks a wrong pick and reveals the right choice after Check', async () => {
    await renderApp({ profile, course: course() });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
    fireEvent.press(await screen.findByRole('radio', { name: 'evet' }));
    // Nothing is marked before Check.
    expect(screen.queryByRole('radio', { name: /doğru|yanlış/ })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByRole('radio', { name: 'evet, yanlış' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'merhaba, doğru' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'lütfen' })).toBeOnTheScreen();
  });

  it('marks a right pick correct', async () => {
    await renderApp({ profile, course: course() });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
    fireEvent.press(await screen.findByRole('radio', { name: 'merhaba' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    expect(await screen.findByRole('radio', { name: 'merhaba, doğru' })).toBeOnTheScreen();
    expect(screen.queryByRole('radio', { name: /yanlış/ })).toBeNull();
  });
});
