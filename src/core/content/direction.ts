import type { LangSide } from '../../lang';

// An exercise's direction (SPEC §9.2), named by the side the answer is on:
// `toTarget` = prompt in the source language, answer in the target language
// (Turkish → German); `toSource` = the other way. Code asks which side a
// text is on, never which language (src/lang).
export const DIRECTIONS = ['toTarget', 'toSource'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const answerSide = (direction: Direction): LangSide => (direction === 'toTarget' ? 'target' : 'source');
export const promptSide = (direction: Direction): LangSide => (direction === 'toTarget' ? 'source' : 'target');
