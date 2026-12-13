/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import type { ItemMemory, Profile } from '../../../core/types';
import { recordLessonCompletion } from '../../../data/lessonProgressRepo';
import { getMemory, upsertMemory } from '../../../data/memoryRepo';
import { appendReviewLog } from '../../../data/reviewLogRepo';
import type { Db } from '../../../data/db';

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

const due: ItemMemory = {
  itemId: 'item.hello',
  state: 'review',
  difficulty: 5,
  stability: 2,
  due: '2026-10-17T08:00:00.000Z',
  lastReview: '2026-10-15T08:00:00.000Z',
  reps: 2,
  lapses: 0,
};

// Four learned words (fixture: hello, yes, no, please); only `hello` is due.
async function learnedWords(db: Db, helloDue = true) {
  await upsertMemory(db, helloDue ? due : { ...due, due: '2026-10-30T08:00:00.000Z' });
  for (const id of ['item.yes', 'item.no', 'item.please']) {
    await upsertMemory(db, { ...due, itemId: id, due: '2026-10-30T08:00:00.000Z' });
  }
  await recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-15T08:00:00.000Z');
}

describe('review hub (SPEC §5.5, Phase 12 R4)', () => {
  it('starts the due review from the hub, saves it and counts it as a session', async () => {
    const { db } = await renderApp({ profile, prepare: (database) => learnedWords(database) });

    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 1 kelime' }));
    expect(await screen.findByTestId('review-hub')).toBeOnTheScreen();
    expect(screen.getByText('1 kelime tekrar bekliyor')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Başla' }));

    expect(await screen.findByTestId('practice-screen')).toBeOnTheScreen();
    expect(await screen.findByText('hello')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('radio', { name: 'merhaba' }));
    fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));

    expect(await screen.findByText('Tekrar tamamlandı!')).toBeOnTheScreen();
    expect(screen.getByText('10 tekrar + 1 doğruluk bonusu')).toBeOnTheScreen();
    expect(await getMemory(db, 'item.hello')).toMatchObject({ reps: 3, lastReview: '2026-10-18T09:00:00.000Z' });

    // "Devam" returns to the hub, which reloads: nothing due any more.
    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    expect(await screen.findByTestId('review-hub')).toBeOnTheScreen();
    expect(await screen.findByText('Bugün tekrar edilecek kelime yok')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Geri dön' }));
    expect(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' })).toBeOnTheScreen();
    expect(screen.getByText('Bugün 1/1 oturum')).toBeOnTheScreen();
  });

  it('offers practice when nothing is due: weak words play, update memory and count as a session', async () => {
    const { db } = await renderApp({ profile, prepare: (database) => learnedWords(database, false) });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    expect(await screen.findByText('Bugün tekrar edilecek kelime yok')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Başla' })).toBeNull();

    fireEvent.press(screen.getByRole('button', { name: 'Zayıf kelimeler, 4 kelime' }));
    expect(await screen.findByTestId('practice-screen')).toBeOnTheScreen();
    // Four words → four exercises (choices or tiles, authored or generated);
    // answer anything, wrong ones come back once (SPEC §5.4).
    await screen.findByLabelText('İlerleme: 0/4');
    const over = () => screen.queryByText('Kaydediliyor…') || screen.queryByText('Alıştırma tamamlandı!');
    for (let step = 0; step < 10 && !over(); step++) {
      if (!screen.queryByRole('button', { name: 'Kontrol et' })) {
        await new Promise((r) => setTimeout(r, 20));
        continue;
      }
      const radio = screen.queryAllByRole('radio')[0];
      const tile = screen.queryAllByRole('button', { name: /, ekle$/ })[0];
      if (radio) fireEvent.press(radio);
      else if (tile) fireEvent.press(tile);
      fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
      fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
      await new Promise((r) => setTimeout(r, 0));
    }
    expect(await screen.findByText('Alıştırma tamamlandı!')).toBeOnTheScreen();
    expect(screen.getByText(/10 alıştırma \+ \d doğruluk bonusu/)).toBeOnTheScreen();
    expect(await getMemory(db, 'item.hello')).toMatchObject({ lastReview: '2026-10-18T09:00:00.000Z' });

    fireEvent.press(screen.getByRole('button', { name: 'Devam' }));
    expect(await screen.findByTestId('review-hub')).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Geri dön' }));
    expect(await screen.findByText('Bugün 1/1 oturum')).toBeOnTheScreen();
  });

  it('practises recent mistakes, most recent first', async () => {
    await renderApp({
      profile,
      prepare: async (database) => {
        await learnedWords(database, false);
        await appendReviewLog(database, {
          itemId: 'item.yes',
          exerciseId: 'e',
          reviewedAt: '2026-10-16T08:00:00.000Z',
          rating: 1,
          correct: false,
          usedHint: false,
          hadTypo: false,
          durationMs: 0,
        });
      },
    });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Son hatalarım, 1 kelime' }));
    expect(await screen.findByTestId('practice-screen')).toBeOnTheScreen();
    expect(await screen.findByText('yes')).toBeOnTheScreen();
  });

  it('says so calmly when there are no learned words yet', async () => {
    await renderApp({ profile });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    expect(await screen.findByText('Önce birkaç ders bitir; sonra burada alıştırma yapabilirsin.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Zayıf kelimeler/ })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Geri dön' }));
    expect(await screen.findByTestId('path-screen')).toBeOnTheScreen();
  });

  it('shows the mistakes card as empty when there were none in 14 days', async () => {
    await renderApp({ profile, prepare: (database) => learnedWords(database, false) });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    expect(await screen.findByText('Son 14 günde hata yok')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Son hatalarım, Son 14 günde hata yok' })).toBeDisabled();
  });
});

describe('unit / section picker (SPEC §5.5 "Ünite seç", Phase 12 R5)', () => {
  it('lists sections and units with learned words and starts a practice on them', async () => {
    await renderApp({ profile, prepare: (database) => learnedWords(database, false) });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ünite seç, Bir ünite veya bölümün kelimeleri' }));

    // Sections fold like the path; the first one opens by default.
    expect(await screen.findByRole('button', { name: 'Bölümün tamamı · 4 kelime' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Merhaba! · 4 kelime' })).toBeOnTheScreen();
    fireEvent.press(screen.getByRole('button', { name: 'Başlangıç, bölümü kapat' }));
    expect(screen.queryByRole('button', { name: 'Merhaba! · 4 kelime' })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Başlangıç, bölümü aç' }));

    fireEvent.press(await screen.findByRole('button', { name: 'Merhaba! · 4 kelime' }));
    expect(await screen.findByTestId('practice-screen')).toBeOnTheScreen();
    expect(await screen.findByLabelText('İlerleme: 0/4')).toBeOnTheScreen();
  });

  it('practises a whole section', async () => {
    await renderApp({ profile, prepare: (database) => learnedWords(database, false) });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Ünite seç, Bir ünite veya bölümün kelimeleri' }));
    fireEvent.press(await screen.findByRole('button', { name: 'Bölümün tamamı · 4 kelime' }));
    expect(await screen.findByLabelText('İlerleme: 0/4')).toBeOnTheScreen();
  });

  it('hides the picker when nothing is learned yet', async () => {
    await renderApp({ profile });
    fireEvent.press(await screen.findByRole('button', { name: 'Tekrar et, 0 kelime' }));
    await screen.findByText('Önce birkaç ders bitir; sonra burada alıştırma yapabilirsin.');
    expect(screen.queryByRole('button', { name: /Ünite seç/ })).toBeNull();
  });
});
