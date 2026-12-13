/**
 * @jest-environment node
 */
import { englishWords, isKnownWord, maxWordsFor, parseSentence, selectPairs, tatoebaArgs, vocabularyUpTo } from '../tatoeba';

const vocab = new Set(['i', 'you', 'am', 'are', 'is', 'a', 'cat', 'like', 'not', 'do', 'book', 'play', 'happy', 'study', 'it', 'let', 'us', 'go']);

describe('parseSentence', () => {
  it('reads id, text and author of a detailed export line', () => {
    expect(parseSentence('1277\teng\tI have to go to sleep.\tvinhan\t\\N\t2009-11-25 23:20:59')).toEqual({
      id: 1277,
      lang: 'eng',
      text: 'I have to go to sleep.',
      author: 'vinhan',
    });
  });

  it('keeps an empty author when the sentence has no owner', () => {
    expect(parseSentence('5\ttur\tMerhaba.\t\\N\t\\N\t\\N')).toMatchObject({ author: '' });
    expect(parseSentence('not a sentence')).toBeNull();
  });
});

describe('englishWords', () => {
  it('lowercases and expands contractions', () => {
    expect(englishWords("I'm happy, you aren't. Don't go! Let's play.")).toEqual([
      'i', 'am', 'happy', 'you', 'are', 'not', 'do', 'not', 'go', 'let', 'us', 'play',
    ]);
  });
});

describe('isKnownWord', () => {
  it('accepts A1 words and their regular -s, -es, -ies, -ed and -ing forms', () => {
    for (const w of ['cat', 'cats', 'books', 'likes', 'liked', 'playing', 'played', 'studies', 'studied', 'liking']) {
      expect([w, isKnownWord(w, vocab)]).toEqual([w, true]);
    }
  });

  it('rejects other words and numbers', () => {
    for (const w of ['dog', 'went', '42', 'cats2']) expect([w, isKnownWord(w, vocab)]).toEqual([w, false]);
  });
});

describe('selectPairs', () => {
  const eng = [
    { id: 1, lang: 'eng', text: 'I like cats.', author: 'a' },
    { id: 2, lang: 'eng', text: 'You are not a dog.', author: 'b' },
    { id: 3, lang: 'eng', text: 'I am a cat and you are a cat and it is a cat.', author: 'c' },
    { id: 4, lang: 'eng', text: 'Do you like books?', author: 'd' },
  ];
  const tur = [
    { id: 11, lang: 'tur', text: 'Kedileri severim.', author: 'x' },
    { id: 12, lang: 'tur', text: 'Kedileri seviyorum.', author: 'y' },
    { id: 13, lang: 'tur', text: 'Sen köpek değilsin.', author: 'x' },
    { id: 14, lang: 'tur', text: 'Kitapları sever misin?', author: '' },
  ];
  const links: [number, number][] = [
    [1, 11],
    [1, 12],
    [2, 13],
    [3, 11],
    [4, 14],
  ];

  it('keeps short pairs whose English uses only known words, with every translation and its author', () => {
    const pairs = selectPairs({ eng, tur, links, vocab, maxWords: 8 });
    expect(pairs).toEqual([
      {
        id: 1,
        en: 'I like cats.',
        author: 'a',
        translations: [
          { id: 11, tr: 'Kedileri severim.', author: 'x' },
          { id: 12, tr: 'Kedileri seviyorum.', author: 'y' },
        ],
      },
      { id: 4, en: 'Do you like books?', author: 'd', translations: [{ id: 14, tr: 'Kitapları sever misin?', author: '' }] },
    ]);
  });
});

describe('tatoebaArgs (npm run tatoeba -- <folder> [level])', () => {
  it('reads the folder and the level, A1 by default', () => {
    expect(tatoebaArgs(['exports'])).toEqual({ dir: 'exports', level: 'A1' });
    expect(tatoebaArgs(['exports', 'b1'])).toEqual({ dir: 'exports', level: 'B1' });
  });

  it('rejects a level the word lists do not have', () => {
    expect(() => tatoebaArgs(['exports', 'C1'])).toThrow('A1, A2, B1 or B2');
  });
});

describe('vocabularyUpTo (Phase 11: taught words at or below a level)', () => {
  const lists = {
    A1: [{ headword: 'cat', inCourse: true }, { headword: 'bee', inCourse: false }],
    A2: [{ headword: 'Area', inCourse: true }, { headword: 'among', inCourse: false }],
    B1: [{ headword: 'abandon', inCourse: true }],
  };

  it('joins the lists up to the level and keeps only words the course teaches', () => {
    expect([...vocabularyUpTo('A2', lists)].sort()).toEqual(['area', 'cat']);
  });

  it('includes higher levels only when asked', () => {
    expect(vocabularyUpTo('B1', lists).has('abandon')).toBe(true);
    expect(vocabularyUpTo('A1', lists).has('area')).toBe(false);
  });

  it('skips a level whose list is missing', () => {
    expect([...vocabularyUpTo('B2', lists)].sort()).toEqual(['abandon', 'area', 'cat']);
  });
});

describe('maxWordsFor', () => {
  it('allows longer sentences at higher levels', () => {
    expect([maxWordsFor('A1'), maxWordsFor('A2'), maxWordsFor('B1'), maxWordsFor('B2')]).toEqual([8, 10, 12, 15]);
  });
});
