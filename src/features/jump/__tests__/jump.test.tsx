/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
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

function twoSections() {
  const files = validCourse();
  files.course.sections.push({ id: 'en-tr.s2', order: 2, cefr: 'A1', title: 'Temel 1', unitFiles: ['u02.json'] });
  files.units['u02.json'] = {
    id: 'en-tr.u02',
    sectionId: 'en-tr.s2',
    order: 1,
    title: 'Evim',
    canDo: 'x',
    guidebook: '',
    lessons: [{ id: 'en-tr.u02.l01', order: 1, kind: 'learn', newItemIds: [], exercises: [files.units['u01.json']!.lessons[0]!.exercises[0]!] }],
  };
  return buildCourse(files);
}

// Answers whatever is on screen, wrongly where it can (typed "zzz", one tile).
async function answerWrong() {
  for (let step = 0; step < 12 && screen.queryByRole('button', { name: 'Kontrol et' }); step++) {
    const input = screen.queryByLabelText('Cevabını yaz');
    const tile = screen.queryAllByRole('button', { name: /, ekle$/ })[0];
    const radio = screen.queryAllByRole('radio')[0];
    if (input) fireEvent.changeText(input, 'zzz');
    else if (tile) fireEvent.press(tile);
    else if (radio) fireEvent.press(radio);
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    await new Promise((r) => setTimeout(r, 0));
  }
}

describe('jump ahead (SPEC §4.3)', () => {
  it('offers a jump only for a section not reached yet, and explains the test', async () => {
    await renderApp({ profile, course: twoSections() });
    expect(await screen.findByRole('button', { name: 'Temel 1: bu bölüme atla' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Başlangıç: bu bölüme atla' })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Temel 1: bu bölüme atla' }));
    expect(await screen.findByText('Atlama testi')).toBeOnTheScreen();
    expect(screen.getByText(/4 kelime/)).toBeOnTheScreen();
    expect(screen.getByText(/%80/)).toBeOnTheScreen();
  });

  it('a failed test changes nothing and says so kindly', async () => {
    await renderApp({ profile, course: twoSections() });
    fireEvent.press(await screen.findByRole('button', { name: 'Temel 1: bu bölüme atla' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Teste başla' }));
    await answerWrong();
    expect(await screen.findByText('Tekrar tamamlandı!')).toBeOnTheScreen();
    expect(screen.getByText(/Henüz değil/)).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    expect(await screen.findByRole('button', { name: 'Ders 1, şimdi' })).toBeOnTheScreen();
  }, 20000);
});
