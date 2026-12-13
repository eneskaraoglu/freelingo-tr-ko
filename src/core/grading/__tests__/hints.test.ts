import { en } from '../../../lang/en';
import { tr } from '../../../lang/tr';
import type { ContentItem } from '../../content/schema';
import { hintFor, promptWords } from '../hints';

const items: ContentItem[] = [
  { id: 'item.yes', text: 'yes', translations: ['evet'], cefr: 'preA1' },
  { id: 'item.please', text: 'please', translations: ['lütfen'], cefr: 'preA1' },
  { id: 'item.fine', text: 'fine', translations: ['iyi'], cefr: 'preA1' },
  { id: 'item.i', text: 'I', translations: ['ben'], cefr: 'preA1' },
];

const languages = { source: tr, target: en };

describe('promptWords', () => {
  it('splits the prompt into tappable words, keeping punctuation for display', () => {
    expect(promptWords('Evet, lütfen.')).toEqual(['Evet,', 'lütfen.']);
  });
});

describe('hintFor (SPEC §6.6)', () => {
  it('translates a Turkish prompt word into English', () => {
    expect(hintFor('lütfen.', 'toTarget', items, languages)).toBe('please');
    expect(hintFor('Evet,', 'toTarget', items, languages)).toBe('yes');
  });

  it('finds the base word inside a Turkish word with a suffix', () => {
    expect(hintFor('iyiyim.', 'toTarget', items, languages)).toBe('fine');
  });

  it('translates an English prompt word into Turkish', () => {
    expect(hintFor('I', 'toSource', items, languages)).toBe('ben');
    expect(hintFor('Please!', 'toSource', items, languages)).toBe('lütfen');
  });

  it('returns null for a word the exercise does not teach', () => {
    expect(hintFor('Ali', 'toTarget', items, languages)).toBeNull();
  });
});
