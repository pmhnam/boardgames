import { describe, expect, it } from 'vitest';
import { isBoardKey, moveFocus } from './gridFocus';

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
