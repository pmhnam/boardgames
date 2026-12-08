import { describe, expect, it } from 'vitest';
import { addedRowIndex, onStraightLine, rowCol } from './board-geometry';

describe('rowCol', () => {
  it('reads a board index as a row and a column', () => {
    expect(rowCol(0, 9)).toEqual({ row: 0, col: 0 });
    expect(rowCol(10, 9)).toEqual({ row: 1, col: 1 });
    expect(rowCol(26, 9)).toEqual({ row: 2, col: 8 });
  });
});

describe('onStraightLine', () => {
  it('holds along a row, a column and both diagonals', () => {
    expect(onStraightLine(0, 4, 9)).toBe(true);
    expect(onStraightLine(1, 19, 9)).toBe(true);
    expect(onStraightLine(0, 20, 9)).toBe(true);
    expect(onStraightLine(8, 16, 9)).toBe(true);
  });

  it('does not hold for a pair joined from the end of a row to the start of the next', () => {
    expect(onStraightLine(8, 9, 9)).toBe(false);
    expect(onStraightLine(7, 10, 9)).toBe(false);
  });
});

describe('addedRowIndex', () => {
  it('counts rows from the first added number', () => {
    expect(addedRowIndex(27, 27, 9)).toBe(0);
    expect(addedRowIndex(35, 27, 9)).toBe(0);
    expect(addedRowIndex(36, 27, 9)).toBe(1);
  });

  it('counts an add that starts part-way along a row from that row', () => {
    expect(addedRowIndex(25, 25, 9)).toBe(0);
    expect(addedRowIndex(27, 25, 9)).toBe(1);
  });
});
