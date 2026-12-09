import { describe, expect, it } from 'vitest';
import { wordToSend } from './word';

describe('the word a speaker sends', () => {
  it('puts the syllable to follow before what was typed', () => {
    expect(wordToSend('mèo', ' con ')).toBe('mèo con');
  });

  it('sends a whole word typed out as it is', () => {
    expect(wordToSend('mèo', 'Mèo  Con')).toBe('Mèo Con');
  });

  it('sends nothing for nothing typed', () => {
    expect(wordToSend('mèo', '   ')).toBeNull();
  });
});
