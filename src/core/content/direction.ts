import type { LangSide } from '../../lang';

// An exercise's direction as written in the content: 'en-tr' = prompt in the
// target language, answer in the source language; 'tr-en' = the other way.
// Code asks which side a text is on, never which language (src/lang).
export type Direction = 'en-tr' | 'tr-en';

export const answerSide = (direction: Direction): LangSide => (direction === 'tr-en' ? 'target' : 'source');
export const promptSide = (direction: Direction): LangSide => (direction === 'tr-en' ? 'source' : 'target');
