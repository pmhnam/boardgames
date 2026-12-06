import { describe, expect, it } from 'vitest';
import { isConnected } from '../src/rules/path.rules.js';
import { findPairs } from '../src/rules/pairs.rules.js';
import { at, cellsFrom } from './fixtures/states.js';

const W = 4;
const connected = (rows: string[], a: number, b: number) =>
  isConnected(cellsFrom(rows), rows[0]!.length, a, b);

describe('isConnected', () => {
  it('joins neighbours along a row', () => {
    expect(connected(['1234', '5678'], at(W, 0, 1), at(W, 0, 2))).toBe(true);
  });

  it('joins across cleared cells in a row, in either order', () => {
    const rows = ['1..9', '5678'];
    expect(connected(rows, at(W, 0, 0), at(W, 0, 3))).toBe(true);
    expect(connected(rows, at(W, 0, 3), at(W, 0, 0))).toBe(true);
  });

  it('is blocked by a number between them in a row', () => {
    expect(connected(['1239', '5678'], at(W, 0, 0), at(W, 0, 3))).toBe(false);
  });

  it('runs on from the end of a row to the start of the next', () => {
    expect(connected(['1234', '5678'], at(W, 0, 3), at(W, 1, 0))).toBe(true);
  });

  it('runs on across a cleared row and cleared row ends', () => {
    expect(connected(['12.4', '....', '..78'], at(W, 0, 3), at(W, 2, 2))).toBe(true);
    expect(connected(['12.4', '..6.', '..78'], at(W, 0, 3), at(W, 2, 2))).toBe(false);
  });

  it('joins straight down, through cleared cells', () => {
    expect(connected(['1234', '5678'], at(W, 0, 1), at(W, 1, 1))).toBe(true);
    expect(connected(['1234', '5.78', '9123'], at(W, 0, 1), at(W, 2, 1))).toBe(true);
  });

  it('is blocked straight down by a number between', () => {
    expect(connected(['1234', '5678', '9123'], at(W, 0, 1), at(W, 2, 1))).toBe(false);
  });

  it('joins diagonally both ways, through cleared cells', () => {
    const rows = ['1234', '5.78', '9123'];
    expect(connected(rows, at(W, 0, 0), at(W, 2, 2))).toBe(true);
    expect(connected(['1234', '56.8', '9123'], at(W, 0, 3), at(W, 2, 1))).toBe(true);
  });

  it('is blocked diagonally by a number between', () => {
    expect(connected(['1234', '5678', '9123'], at(W, 0, 0), at(W, 2, 2))).toBe(false);
  });

  it('never wraps a diagonal round the side of the board', () => {
    // Index 3 (row 0, last column) + columns + 1 is index 8, the start of row 2: not a diagonal.
    expect(connected(['1234', '....', '5678'], 3, 8)).toBe(true); // only by reading order
    expect(connected(['1234', '5...', '5678'], 3, 8)).toBe(false);
    // Down-left from the first column would land on the same row's end.
    expect(connected(['1234', '5678', '9123'], at(W, 1, 0), at(W, 1, 0) + W - 1)).toBe(false);
  });

  it('refuses unaligned cells and a cell with itself', () => {
    expect(connected(['1234', '5678'], at(W, 0, 0), at(W, 1, 2))).toBe(false);
    expect(connected(['1234', '5678'], 2, 2)).toBe(false);
  });
});

describe('findPairs', () => {
  it('lists each pair once, in board order', () => {
    expect(findPairs(cellsFrom(['1946', '2223']), W)).toEqual([
      { a: 0, b: 1 }, // 1 9 across
      { a: 2, b: 3 }, // 4 6 across
      { a: 4, b: 5 },
      { a: 5, b: 6 },
    ]);
  });

  it('finds nothing on a board without a pair', () => {
    expect(findPairs(cellsFrom(['1234']), W)).toEqual([]);
  });
});
