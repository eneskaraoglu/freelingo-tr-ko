/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import type { Profile } from '../../../core/types';
import { t } from '../../../i18n';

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
  soundEffects: true,
  reminderAsked: true,
  theme: 'system',
};

// Found on an Android 9 phone: the header sat under the status bar and the
// "Kontrol et" button under the navigation bar.
const insets = { top: 30, bottom: 48, left: 0, right: 0 };
const flat = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

describe('safe areas', () => {
  it('keeps onboarding clear of the status bar and the navigation bar', async () => {
    await renderApp({ insets });
    await screen.findByText(t.welcome.tagline);
    expect(flat('screen')).toMatchObject({ paddingTop: 30, paddingBottom: 48 });
  });

  it('keeps the path header below the status bar', async () => {
    await renderApp({ profile, insets });
    await screen.findByTestId('path-screen');
    expect(flat('path-screen')).toMatchObject({ paddingTop: 30 });
  });

  it('keeps the lesson Check button above the navigation bar', async () => {
    await renderApp({ profile, insets });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
    await screen.findByTestId('lesson-screen');
    expect(flat('lesson-screen')).toMatchObject({ paddingTop: 30, paddingBottom: 48 });
  });
});
