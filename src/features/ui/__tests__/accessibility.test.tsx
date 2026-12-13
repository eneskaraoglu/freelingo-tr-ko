/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse, validSheet } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { recordLessonCompletion } from '../../../data/lessonProgressRepo';
import { auditScreen, uncoloredText } from './a11yAudit';
import { t } from '../../../i18n';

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
  reminderEnabled: true,
  reminderTime: '19:00',
  freezesHeld: 1,
  showStreak: true,
  speechRate: 'normal',
  soundEffects: true,
  reminderAsked: true,
  theme: 'system',
};

// One lesson with one exercise of every type, so every exercise screen is audited.
function everyExerciseCourse() {
  const files = validCourse();
  const [l1, l2] = files.units['u01.json']!.lessons;
  l1!.newItemIds = ['item.hello', 'item.yes', 'item.no', 'item.please'];
  l2!.newItemIds = [];
  l1!.exercises = [
    ...l1!.exercises,
    ...l2!.exercises,
    { id: 'en-tr.u01.l01.s01', type: 'speak', itemIds: ['item.hello'], targetItemIds: ['item.hello'], text: 'Hello!', translation: 'Merhaba!' },
  ];
  l2!.exercises = [l1!.exercises[0]!];
  return buildCourse(files);
}

// Walked in the dark theme, so text without a theme colour (it would be
// black on black) fails too (SPEC §8.10).
const noProblems = () => {
  expect(auditScreen()).toEqual([]);
  expect(uncoloredText()).toEqual([]);
};

describe('accessibility audit (SPEC §8.9): every control has a role and a label', () => {
  it('onboarding', async () => {
    await renderApp({ scheme: 'dark' });
    await screen.findByText(t.welcome.tagline);
    noProblems();
    fireEvent.press(screen.getByRole('button', { name: 'Başla' }));
    await screen.findByText('Nereden başlamak istersin?');
    noProblems();
    fireEvent.press(screen.getByRole('button', { name: /Yeni başlıyorum/ }));
    await screen.findByText('Günlük hedefin ne olsun?');
    noProblems();
  });

  it('path, guidebook, settings and the empty review screen', async () => {
    await renderApp({ profile, scheme: 'dark' });
    await screen.findByTestId('path-screen');
    noProblems();

    fireEvent.press(screen.getByRole('button', { name: 'Rehber: Merhaba!' }));
    await screen.findByTestId('guidebook-screen');
    noProblems();

  });

  it('the Kaynaklar list and a sheet page (Phase 12 K2)', async () => {
    const files = validCourse();
    files.course.sheetFiles = ['greetings.json'];
    files.sheets = { 'greetings.json': validSheet() };
    await renderApp({ profile, scheme: 'dark', course: buildCourse(files) });
    fireEvent.press(await screen.findByRole('button', { name: 'Kaynaklar' }));
    await screen.findByTestId('sheets-screen');
    noProblems();
    fireEvent.press(screen.getByRole('button', { name: 'Kaynak: Selamlaşma' }));
    await screen.findByTestId('sheet-screen');
    noProblems();
  });

  it('the review hub with nothing learned yet (Phase 12 R4)', async () => {
    await renderApp({ profile, scheme: 'dark' });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    await screen.findByTestId('review-hub');
    noProblems();
  });

  it('settings and the empty review screen', async () => {
    await renderApp({ profile, scheme: 'dark', prepare: (db) => recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-15T08:00:00.000Z') });
    fireEvent.press(await screen.findByRole('button', { name: 'Ayarlar' }));
    await screen.findByTestId('settings-screen');
    noProblems();
  });

  it('every exercise type, its feedback and the results screen', async () => {
    await renderApp({ profile, scheme: 'dark', course: everyExerciseCourse() });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
    await screen.findByTestId('lesson-screen');

    // Walk the lesson: audit each exercise and its feedback, answer anything.
    const lessonOver = () => screen.queryByText('Kaydediliyor…') || screen.queryByText('Ders tamamlandı!');
    for (let step = 0; step < 20 && !lessonOver(); step++) {
      noProblems();
      const listenModel = screen.queryByRole('button', { name: 'Doğrusunu dinle' });
      if (listenModel) {
        // speak checks itself: hear the model, rate yourself, no "Check".
        fireEvent.press(listenModel);
        fireEvent.press(await screen.findByRole('button', { name: 'Doğru söyledim' }));
        await screen.findByRole('button', { name: 'Devam' });
        noProblems();
        fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
        await new Promise((r) => setTimeout(r, 0));
        continue;
      }
      const radio = screen.queryAllByRole('radio')[0];
      const tile = screen.queryAllByRole('button', { name: /, ekle$/ })[0];
      const input = screen.queryByLabelText('Cevabını yaz');
      if (radio) fireEvent.press(radio);
      else if (tile) fireEvent.press(tile);
      else if (input) fireEvent.changeText(input, 'x');
      else {
        // matchPairs: pair every word by tapping its two sides.
        for (const name of ['hello', 'merhaba', 'yes', 'evet', 'no', 'hayır', 'please', 'lütfen']) {
          const b = screen.queryByRole('button', { name });
          if (b) fireEvent.press(b);
        }
      }
      fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
      await screen.findByRole('button', { name: 'Devam' });
      noProblems();
      fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
      await new Promise((r) => setTimeout(r, 0));
    }
    expect(await screen.findByText('Ders tamamlandı!')).toBeOnTheScreen();
    noProblems();
   }, 20000); // walks a whole lesson; slow when checks run in parallel
});

describe('feedback is announced to screen readers', () => {
  it('announces right or wrong after Check', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    const files = validCourse();
    files.units['u01.json']!.lessons[0]!.exercises = [files.units['u01.json']!.lessons[0]!.exercises[0]!];
    await renderApp({ profile, course: buildCourse(files) });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 1, şimdi' }));
    fireEvent.press(await screen.findByRole('radio', { name: 'evet' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    await screen.findByText('Yanlış');
    expect(announce).toHaveBeenCalledWith('Yanlış. Doğru cevap: merhaba');
    announce.mockRestore();
  });
});
