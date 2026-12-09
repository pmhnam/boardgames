import { describe, expect, it } from 'vitest';
import { normalizeSyllable, normalizeWord, splitWord } from '../src/dictionary/normalize.js';

describe('normalizing words', () => {
  it('lower-cases and collapses the spaces between syllables', () => {
    expect(normalizeWord('  Mèo   CON ')).toBe('mèo con');
    expect(normalizeWord('mèo-con')).toBe('mèo con');
  });

  it('treats composed and decomposed accents alike', () => {
    expect(normalizeWord('mèo con')).toBe(normalizeWord('mèo con'));
  });

  it('puts the tone of an open oa, oe or uy on its first vowel', () => {
    expect(normalizeSyllable('hoà')).toBe('hòa');
    expect(normalizeSyllable('khoẻ')).toBe('khỏe');
    expect(normalizeSyllable('thuỷ')).toBe('thủy');
    expect(normalizeWord('hoà bình')).toBe(normalizeWord('hòa bình'));
  });

  it('leaves the tone alone where the spelling is not in doubt', () => {
    expect(normalizeSyllable('quý')).toBe('quý');
    expect(normalizeSyllable('hoàn')).toBe('hoàn');
    expect(normalizeSyllable('khoẻo')).toBe('khoẻo');
  });

  it('keeps tones apart: a different tone is a different syllable', () => {
    expect(normalizeSyllable('mèo')).not.toBe(normalizeSyllable('meo'));
  });

  it('accepts only two syllables written in Vietnamese letters', () => {
    expect(normalizeWord('mèo')).toBeNull();
    expect(normalizeWord('con mèo con')).toBeNull();
    expect(normalizeWord('mèo 2')).toBeNull();
    expect(normalizeWord('')).toBeNull();
    expect(splitWord('con mèo con')).toEqual(['con', 'mèo', 'con']);
  });
});
