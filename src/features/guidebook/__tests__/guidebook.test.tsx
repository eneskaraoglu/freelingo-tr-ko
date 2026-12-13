/**
 * @jest-environment node
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';

import { renderApp } from '../../../app/__tests__/testApp';
import { langPair } from '../../../config/langPair';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';

jest.mock('expo-speech', () => ({
  speak: jest.fn(),
  stop: jest.fn(async () => {}),
  getAvailableVoicesAsync: jest.fn(async () => []),
}));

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

function courseWithGuidebook() {
  const files = validCourse();
  files.units['u01.json']!.guidebook = '## Selamlaşma\n\n- **hello** = merhaba';
  return buildCourse(files);
}

describe('Unit guidebook (SPEC §8.7)', () => {
  it('opens from the unit on the path and shows goal, notes and words', async () => {
    await renderApp({ profile, course: courseWithGuidebook() });

    fireEvent.press(await screen.findByRole('button', { name: 'Rehber: Merhaba!' }));

    expect(await screen.findByTestId('guidebook-screen')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Merhaba!' })).toBeOnTheScreen();
    expect(screen.getByText('Selam verebilirim.')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Selamlaşma' })).toBeOnTheScreen();
    // "hello" appears twice: bold in the notes and in the word list.
    expect(screen.getAllByText('hello')).toHaveLength(2);
    // Word list: every item the unit introduces, with its translations.
    expect(screen.getByText('please')).toBeOnTheScreen();
    expect(screen.getByText('lütfen')).toBeOnTheScreen();
  });

  it('plays a word from the word list', async () => {
    await renderApp({ profile, course: courseWithGuidebook() });
    fireEvent.press(await screen.findByRole('button', { name: 'Rehber: Merhaba!' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Dinle: please' }));
    await waitFor(() => expect(Speech.speak).toHaveBeenCalledWith('please', expect.objectContaining({ language: langPair.ttsLocale })));
  });

  it('is reachable even when the unit is still locked', async () => {
    const files = validCourse();
    files.course.sections[0]!.unitFiles.push('u02.json');
    files.units['u02.json'] = {
      ...files.units['u01.json']!,
      id: 'en-tr.u02',
      order: 2,
      title: 'Ünite 2',
      lessons: [{ ...files.units['u01.json']!.lessons[0]!, id: 'en-tr.u02.l01', newItemIds: [] }],
    };
    await renderApp({ profile, course: buildCourse(files) });

    fireEvent.press(await screen.findByRole('button', { name: 'Rehber: Ünite 2' }));
    expect(await screen.findByTestId('guidebook-screen')).toBeOnTheScreen();
  });
});
