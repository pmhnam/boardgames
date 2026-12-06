import { describe, expect, it } from 'vitest';
import { valuesMatch } from '../src/rules/match.rules.js';

describe('valuesMatch', () => {
  it.each([
    [5, 5],
    [3, 7],
    [4, 4],
    [1, 9],
    [9, 9],
  ])('%i and %i pair up', (x, y) => expect(valuesMatch(x, y)).toBe(true));

  it.each([
    [4, 5],
    [1, 2],
    [9, 2],
  ])('%i and %i do not', (x, y) => expect(valuesMatch(x, y)).toBe(false));
});
