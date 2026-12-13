import type { CourseFiles } from '../schema';

// A small valid course used as the starting point for content tests.
// Each test changes one thing and checks the validator catches it.
export function validCourse(): CourseFiles {
  return {
    course: {
      id: 'en-tr',
      sourceLang: 'tr',
      targetLang: 'en',
      title: 'İngilizce',
      contentVersion: 1,
      sections: [{ id: 'en-tr.s1', order: 1, cefr: 'preA1', title: 'Başlangıç', unitFiles: ['u01.json'] }],
    },
    items: {
      items: [
        { id: 'item.hello', text: 'hello', translations: ['merhaba'], pos: 'interjection', cefr: 'preA1' },
        { id: 'item.yes', text: 'yes', translations: ['evet'], pos: 'adverb', cefr: 'preA1' },
        { id: 'item.no', text: 'no', translations: ['hayır'], pos: 'adverb', cefr: 'preA1' },
        { id: 'item.please', text: 'please', translations: ['lütfen'], pos: 'adverb', cefr: 'preA1' },
      ],
    },
    units: {
      'u01.json': {
        id: 'en-tr.u01',
        sectionId: 'en-tr.s1',
        order: 1,
        title: 'Merhaba!',
        canDo: 'Selam verebilirim.',
        guidebook: '## Selamlaşma',
        lessons: [
          {
            id: 'en-tr.u01.l01',
            order: 1,
            kind: 'learn',
            newItemIds: ['item.hello', 'item.yes'],
            exercises: [
              {
                id: 'en-tr.u01.l01.e01',
                type: 'selectMeaning',
                itemIds: ['item.hello'],
                targetItemIds: ['item.hello'],
                direction: 'toSource',
                prompt: 'hello',
                choices: ['merhaba', 'evet', 'lütfen'],
                answerIndex: 0,
              },
              {
                id: 'en-tr.u01.l01.e02',
                type: 'typeAnswer',
                itemIds: ['item.yes'],
                targetItemIds: ['item.yes'],
                direction: 'toTarget',
                prompt: 'Evet.',
                answers: ['Yes.'],
              },
            ],
          },
          {
            id: 'en-tr.u01.l02',
            order: 2,
            kind: 'learn',
            newItemIds: ['item.no', 'item.please'],
            exercises: [
              {
                id: 'en-tr.u01.l02.e01',
                type: 'matchPairs',
                itemIds: ['item.hello', 'item.yes', 'item.no', 'item.please'],
                targetItemIds: ['item.no', 'item.please'],
                pairs: [
                  { itemId: 'item.hello', target: 'hello', source: 'merhaba' },
                  { itemId: 'item.yes', target: 'yes', source: 'evet' },
                  { itemId: 'item.no', target: 'no', source: 'hayır' },
                  { itemId: 'item.please', target: 'please', source: 'lütfen' },
                ],
              },
              {
                id: 'en-tr.u01.l02.e02',
                type: 'wordBank',
                itemIds: ['item.yes', 'item.please'],
                targetItemIds: ['item.please'],
                direction: 'toTarget',
                prompt: 'Evet, lütfen.',
                answer: 'Yes, please.',
                distractors: ['no', 'hello'],
              },
              {
                id: 'en-tr.u01.l02.e03',
                type: 'listenTap',
                itemIds: ['item.no', 'item.please'],
                targetItemIds: ['item.no'],
                answer: 'No, please.',
                distractors: ['yes', 'hello'],
                slowAudio: true,
              },
            ],
          },
        ],
      },
    },
  };
}

// A small valid reference sheet (SPEC §9.5), for sheet tests. Rows refer
// to the fixture's items where they can.
export function validSheet() {
  return {
    id: 'en-tr.sheet.greetings',
    order: 1,
    title: 'Selamlaşma',
    intro: '## Nasıl kullanılır?\n\nKısa bir giriş.',
    columns: ['İfade', 'Anlam', 'Örnek'],
    groups: [
      {
        title: 'Temel',
        rows: [
          { cells: ['hello', 'merhaba', 'Hello, Ali!'], itemId: 'item.hello', example: { target: 'Hello, Ali!', source: 'Merhaba Ali!' } },
          { cells: ['yes', 'evet', 'Yes, please.'], itemId: 'item.yes', example: { target: 'Yes, please.', source: 'Evet, lütfen.' } },
          { cells: ['no', 'hayır', 'No, thanks.'], itemId: 'item.no', example: { target: 'No, thanks.', source: 'Hayır, teşekkürler.' } },
          { cells: ['please', 'lütfen', 'Please sit.'], itemId: 'item.please', example: { target: 'Please sit.', source: 'Lütfen otur.' } },
        ],
      },
    ],
    drill: { kinds: [{ type: 'meaning' as const, promptColumn: 0, answerColumn: 1 }] },
    relatedUnitIds: ['en-tr.u01'],
  };
}
