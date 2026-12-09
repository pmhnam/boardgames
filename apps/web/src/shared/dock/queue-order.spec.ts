import { describe, expect, it } from 'vitest';
import { dropIndex, moveItem } from './queue-order';

describe('moving a queued track', () => {
  it('takes an item out and puts it back at a new place', () => {
    expect(moveItem(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
    expect(moveItem(['a', 'b'], 0, 9)).toEqual(['b', 'a']);
  });

  it('leaves the list as it was for an item that is not there', () => {
    expect(moveItem(['a', 'b'], 5, 0)).toEqual(['a', 'b']);
  });

  it('drops a dragged row past every other row whose middle it has crossed', () => {
    const middles = [10, 30, 50, 70];
    expect(dropIndex(middles, 0, 5)).toBe(0);
    expect(dropIndex(middles, 0, 35)).toBe(1);
    expect(dropIndex(middles, 0, 99)).toBe(3);
    expect(dropIndex(middles, 3, 25)).toBe(1);
    expect(dropIndex(middles, 3, 0)).toBe(0);
    expect(dropIndex(middles, 1, 31)).toBe(1);
  });
});
