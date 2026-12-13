/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { listAnswerReports } from '../../../data/answerReportRepo';
import { listReviewLogForItem } from '../../../data/reviewLogRepo';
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

// Lesson 1 = two typeAnswer exercises.
function course() {
  const files = validCourse();
  const unit = files.units['u01.json']!;
  files.items.items.push({ id: 'item.thank_you', text: 'thank you', translations: ['teşekkürler'], cefr: 'preA1' });
  unit.lessons[0]!.newItemIds = ['item.hello', 'item.yes', 'item.thank_you'];
  unit.lessons[0]!.exercises = [
    {
      id: 'en-tr.u01.l01.e01',
      type: 'typeAnswer',
      itemIds: ['item.thank_you'],
      targetItemIds: ['item.thank_you'],
      direction: 'toTarget',
      prompt: 'Teşekkürler.',
      answers: ['Thank you.'],
    },
    {
      id: 'en-tr.u01.l01.e02',
      type: 'typeAnswer',
      itemIds: ['item.thank_you'],
      targetItemIds: ['item.thank_you'],
      direction: 'toSource',
      prompt: 'thank you',
      answers: ['teşekkürler'],
    },
  ];
  return buildCourse(files);
}

async function openLesson() {
  const app = await renderApp({ profile, course: course() });
  fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
  await screen.findByTestId('lesson-screen');
  return app;
}

const type = (text: string) => fireEvent.changeText(screen.getByLabelText('Cevabını yaz'), text);
const check = () => fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));

describe('typeAnswer exercise', () => {
  it('enables Check once something is typed and accepts the right answer', async () => {
    await openLesson();
    expect(screen.getByText(t.lesson.typeAnswer['toTarget'])).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Kontrol et' })).toBeDisabled();
    type('thank you');
    check();
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
  });

  it('accepts a small typo, says so and shows the corrected word', async () => {
    const { db } = await openLesson();
    type('Thnak you');
    check();
    expect(await screen.findByText('Doğru, ama küçük bir yazım hatası var')).toBeOnTheScreen();
    expect(screen.getByText('Düzeltilen: thank')).toBeOnTheScreen();

    // The typo makes the rating Hard (SPEC §3.3).
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    type('teşekkürler');
    check();
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    await screen.findByText('Ders tamamlandı!');
    expect(await listReviewLogForItem(db, 'item.thank_you')).toEqual([
      expect.objectContaining({ rating: 2, hadTypo: true, correct: true }),
    ]);
  });

  it('accepts Turkish typed without Turkish letters and shows the spelling', async () => {
    await openLesson();
    type('thank you');
    check();
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    type('tesekkurler');
    check();
    expect(await screen.findByText('Doğru!')).toBeOnTheScreen();
    expect(screen.getByText('Türkçe harflerle: teşekkürler')).toBeOnTheScreen();
  });

  it('lets the learner report a rejected answer, saved on the device', async () => {
    const { db } = await openLesson();
    type('Thanks');
    check();
    expect(await screen.findByText('Yanlış')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Cevabım doğru olmalı' }));
    expect(await screen.findByText('Teşekkürler, kaydedildi.')).toBeOnTheScreen();
    expect(await listAnswerReports(db)).toEqual([
      { exerciseId: 'en-tr.u01.l01.e01', answer: 'Thanks', reportedAt: '2026-10-18T09:00:00.000Z' },
    ]);
  });
});
