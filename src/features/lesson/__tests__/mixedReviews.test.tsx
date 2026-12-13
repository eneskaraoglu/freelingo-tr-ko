/**
 * @jest-environment node
 */
import { fireEvent, screen } from '@testing-library/react-native';

import { renderApp } from '../../../app/__tests__/testApp';
import { buildCourse } from '../../../core/content/buildCourse';
import { validCourse } from '../../../core/content/__tests__/fixtures';
import type { Profile } from '../../../core/types';
import { recordLessonCompletion } from '../../../data/lessonProgressRepo';
import { getMemory, upsertMemory } from '../../../data/memoryRepo';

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

// Lesson 1 (already done) taught hello and yes. Lesson 2 introduces 3 new
// words with 3 selectMeaning exercises, so 1 due review is mixed in.
function course() {
  const files = validCourse();
  files.items.items.push({ id: 'item.thanks', text: 'thanks', translations: ['sağ ol'], pos: 'phrase', cefr: 'preA1' });
  const l2 = files.units['u01.json']!.lessons[1]!;
  l2.newItemIds = ['item.no', 'item.please', 'item.thanks'];
  const sm = (id: string, itemId: string, prompt: string, choices: string[]) => ({
    id,
    type: 'selectMeaning' as const,
    itemIds: [itemId],
    targetItemIds: [itemId],
    direction: 'toSource' as const,
    prompt,
    choices,
    answerIndex: 0,
  });
  l2.exercises = [
    sm('en-tr.u01.l02.e01', 'item.no', 'no', ['hayır', 'evet', 'lütfen']),
    sm('en-tr.u01.l02.e02', 'item.please', 'please', ['lütfen', 'evet', 'hayır']),
    sm('en-tr.u01.l02.e03', 'item.thanks', 'thanks', ['sağ ol', 'evet', 'hayır']),
  ];
  return buildCourse(files);
}

describe('due reviews inside a learn lesson (SPEC §5.4)', () => {
  it('mixes a due word from an earlier lesson into the lesson and reviews it', async () => {
    const { db } = await renderApp({
      profile,
      course: course(),
      prepare: async (database) => {
        await recordLessonCompletion(database, 'en-tr.u01.l01', 1, '2026-10-15T08:00:00.000Z');
        await upsertMemory(database, {
          itemId: 'item.hello',
          state: 'review',
          difficulty: 5,
          stability: 2,
          due: '2026-10-17T08:00:00.000Z',
          lastReview: '2026-10-15T08:00:00.000Z',
          reps: 2,
          lapses: 0,
        });
      },
    });

    fireEvent.press(await screen.findByRole('button', { name: 'Ders 2, şimdi' }));
    expect(await screen.findByLabelText('İlerleme: 0/4')).toBeOnTheScreen();

    // Answer each exercise by its prompt; "hello" is the mixed-in review.
    const answerFor: Record<string, string> = { no: 'hayır', please: 'lütfen', thanks: 'sağ ol', hello: 'merhaba' };
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      const prompt = Object.keys(answerFor).find((p) => screen.queryByRole('header', { name: p }))!;
      seen.push(prompt);
      fireEvent.press(screen.getByRole('radio', { name: answerFor[prompt]! }));
      fireEvent.press(screen.getByRole('button', { name: 'Kontrol et' }));
      fireEvent.press(await screen.findByRole('button', { name: 'Devam' }));
    }
    expect(seen).toContain('hello');
    expect(seen[0]).not.toBe('hello'); // never starts with a review
    await screen.findByText('Ders tamamlandı!');
    expect(await getMemory(db, 'item.hello')).toMatchObject({ reps: 3 });
  });

  it('adds no reviews when nothing is due', async () => {
    await renderApp({ profile, course: course(), prepare: (db) => recordLessonCompletion(db, 'en-tr.u01.l01', 1, '2026-10-15T08:00:00.000Z') });
    fireEvent.press(await screen.findByRole('button', { name: 'Ders 2, şimdi' }));
    expect(await screen.findByLabelText('İlerleme: 0/3')).toBeOnTheScreen();
  });
});
