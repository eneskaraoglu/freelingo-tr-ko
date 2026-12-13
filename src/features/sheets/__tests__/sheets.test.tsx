/**
 * @jest-environment node
 */
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Speech from 'expo-speech';

import { renderApp } from '../../../app/__tests__/testApp';
import { langPair } from '../../../config/langPair';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse, validSheet } from '../../../core/content/__tests__/fixtures';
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
  soundEffects: false,
  reminderAsked: true,
  theme: 'system',
};

// The fixture course with two sheets (SPEC §9.5).
function courseWithSheets() {
  const files = validCourse();
  files.course.sheetFiles = ['greetings.json', 'numbers.json'];
  files.sheets = {
    'greetings.json': validSheet(),
    'numbers.json': {
      ...validSheet(),
      id: 'en-tr.sheet.numbers',
      order: 2,
      title: 'Sayılar',
      intro: '## Sayılar\n\nBir giriş.',
      groups: [{ title: 'Birler', note: 'İlk on sayı.', rows: [{ cells: ['one', 'bir', 'One tea, please.'] }] }],
      drill: undefined,
      relatedUnitIds: undefined,
    },
  };
  return buildCourse(files);
}

describe('Kaynaklar – reference sheets (SPEC §8.12, Phase 12 K2)', () => {
  it('lists the sheets from the path header and opens one', async () => {
    await renderApp({ profile, course: courseWithSheets() });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    expect(await screen.findByTestId('sheets-screen')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kaynak: Selamlaşma' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kaynak: Sayılar' })).toBeOnTheScreen();

    fireEvent.press(screen.getByRole('button', { name: 'Kaynak: Selamlaşma' }));
    expect(await screen.findByTestId('sheet-screen')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Selamlaşma' })).toBeOnTheScreen();
    // Intro Markdown, group title, the first cell bold with audio, the other
    // cells with their column labels, and the example sentence.
    expect(screen.getByRole('header', { name: 'Nasıl kullanılır?' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Temel' })).toBeOnTheScreen();
    expect(screen.getByText('hello')).toBeOnTheScreen();
    expect(screen.getByText('Anlam: merhaba')).toBeOnTheScreen();
    expect(screen.getByText('Örnek: Hello, Ali!')).toBeOnTheScreen();
    expect(screen.getByText('Merhaba Ali!')).toBeOnTheScreen();
  });

  it('plays the first cell of a row', async () => {
    await renderApp({ profile, course: courseWithSheets() });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynak: Selamlaşma' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Dinle: please' }));
    await waitFor(() => expect(Speech.speak).toHaveBeenCalledWith('please', expect.objectContaining({ language: langPair.ttsLocale })));
  });

  it('links to the related units’ guidebooks and shows group notes', async () => {
    await renderApp({ profile, course: courseWithSheets() });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynak: Selamlaşma' }));
    expect(await screen.findByText('İlgili üniteler')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Rehber: Merhaba!' }));
    expect(await screen.findByTestId('guidebook-screen')).toBeOnTheScreen();
  });

  it('shows group notes and no related-units block when a sheet has none', async () => {
    await renderApp({ profile, course: courseWithSheets() });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynak: Sayılar' }));
    expect(await screen.findByText('İlk on sayı.')).toBeOnTheScreen();
    expect(screen.queryByText('İlgili üniteler')).toBeNull();
  });

  it('is reachable from the review hub', async () => {
    await renderApp({ profile, course: courseWithSheets() });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar, Konu kartları: düzensiz fiiller, zamanlar, edatlar…' }));
    expect(await screen.findByTestId('sheets-screen')).toBeOnTheScreen();
  });

  it('says so when the course has no sheets', async () => {
    await renderApp({ profile });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    expect(await screen.findByText('Henüz kaynak yok.')).toBeOnTheScreen();
  });

  it('joins the columns of a blank drill into one sentence line (Phase 12 K7)', async () => {
    const files = validCourse();
    files.course.sheetFiles = ['greetings.json'];
    files.sheets = {
      'greetings.json': {
        ...validSheet(),
        columns: ['İfade', 'Anlam', 'Cümle başı', 'Edat', 'Cümle sonu'],
        groups: [
          {
            title: 'Zaman',
            rows: [
              { cells: ['in the morning', 'sabahleyin', 'I drink coffee', 'in', 'the morning.'] },
              { cells: ['on Monday', 'pazartesi', 'The meeting is', 'on', 'Monday.'] },
              { cells: ['at night', 'geceleyin', 'Owls hunt', 'at', 'night.'] },
              { cells: ['at noon', 'öğlen', 'We eat', 'at', 'noon.'] },
            ],
          },
        ],
        drill: { kinds: [{ type: 'blank' as const, pattern: '{2} {3} {4}', answerColumns: [3] }] },
      },
    };
    await renderApp({ profile, course: buildCourse(files) });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynak: Selamlaşma' }));
    expect(await screen.findByText('I drink coffee in the morning.')).toBeOnTheScreen();
    expect(screen.getByText('Anlam: sabahleyin')).toBeOnTheScreen();
    expect(screen.queryByText(/^Cümle başı:/)).toBeNull();
    expect(screen.queryByText(/^Edat:/)).toBeNull();
  });
});
