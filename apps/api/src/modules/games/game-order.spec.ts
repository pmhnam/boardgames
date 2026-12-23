import { describe, expect, it } from 'vitest';
import { bringToFront, sortByPosition } from './game-order.js';

describe('sortByPosition', () => {
  it('keeps the registered order when nothing has been placed', () => {
    expect(sortByPosition(['a', 'b', 'c'], new Map())).toEqual(['a', 'b', 'c']);
  });

  it('lists placed games first, and new ones after them as registered', () => {
    const positions = new Map<string, number | null>([
      ['c', 0],
      ['a', 1],
      ['b', null],
    ]);
    expect(sortByPosition(['a', 'b', 'c', 'd'], positions)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('ignores a place held by a game that is no longer registered', () => {
    expect(
      sortByPosition(
        ['a', 'b'],
        new Map([
          ['gone', 0],
          ['b', 1],
        ]),
      ),
    ).toEqual(['b', 'a']);
  });
});

describe('bringToFront', () => {
  it('takes a whole new order as it is', () => {
    expect(bringToFront(['a', 'b', 'c'], ['c', 'a', 'b'])).toEqual(['c', 'a', 'b']);
  });

  it('leaves the games not named behind the others, in the order they had', () => {
    expect(bringToFront(['a', 'b', 'c', 'd'], ['c'])).toEqual(['c', 'a', 'b', 'd']);
  });
});
