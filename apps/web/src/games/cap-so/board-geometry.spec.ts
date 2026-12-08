import { describe, expect, it } from 'vitest';
import { addedRowIndex, isBoardKey, moveFocus, onStraightLine, rowCol } from './board-geometry';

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

describe('moveFocus', () => {
  // 3 columns, 8 cells: the last row holds two.
  const move = (index: number, key: Parameters<typeof moveFocus>[1]) => moveFocus(index, key, 3, 8);

  it('moves along the row without wrapping', () => {
    expect(move(1, 'ArrowRight')).toBe(2);
    expect(move(2, 'ArrowRight')).toBe(2);
    expect(move(3, 'ArrowLeft')).toBe(3);
    expect(move(4, 'ArrowLeft')).toBe(3);
  });

  it('moves along the column and stops at the edges', () => {
    expect(move(1, 'ArrowDown')).toBe(4);
    expect(move(1, 'ArrowUp')).toBe(1);
    expect(move(7, 'ArrowDown')).toBe(7);
  });

  it('lands on the last cell when the short last row has nothing below', () => {
    expect(move(5, 'ArrowDown')).toBe(7);
    expect(move(2, 'PageDown')).toBe(7);
  });

  it('goes to the ends of the row and to the first and last rows', () => {
    expect(move(4, 'Home')).toBe(3);
    expect(move(4, 'End')).toBe(5);
    expect(move(7, 'End')).toBe(7);
    expect(move(7, 'PageUp')).toBe(1);
    expect(move(0, 'PageDown')).toBe(6);
  });

  it('knows which keys are its own', () => {
    expect(isBoardKey('ArrowUp')).toBe(true);
    expect(isBoardKey('Enter')).toBe(false);
  });
});
