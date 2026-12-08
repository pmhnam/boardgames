import type { OAnQuanMove } from '@bgp/game-o-an-quan';
import { describe, expect, it } from 'vitest';
import { gridCellOf, MAX_PEBBLES, pebbles, tableLayout } from './layout';
import { framesOf, stepDelay } from './replay';

describe('ô ăn quan table layout', () => {
  it('puts the first seat along the near side', () => {
    expect(tableLayout(5, 0)).toEqual({
      left: 0,
      right: 6,
      top: [11, 10, 9, 8, 7],
      bottom: [1, 2, 3, 4, 5],
    });
  });

  it('turns the table round for the second seat', () => {
    expect(tableLayout(5, 1)).toEqual({
      left: 6,
      right: 0,
      top: [5, 4, 3, 2, 1],
      bottom: [7, 8, 9, 10, 11],
    });
  });

  it('places each pit in its grid cell, for either seat', () => {
    const near = tableLayout(5, 0);
    expect(gridCellOf(near, 0)).toEqual({ row: '1 / span 2', column: 1 });
    expect(gridCellOf(near, 6)).toEqual({ row: '1 / span 2', column: 7 });
    expect(gridCellOf(near, 1)).toEqual({ row: '2', column: 2 });
    expect(gridCellOf(near, 5)).toEqual({ row: '2', column: 6 });
    expect(gridCellOf(near, 11)).toEqual({ row: '1', column: 2 });

    const far = tableLayout(5, 1);
    expect(gridCellOf(far, 6)).toEqual({ row: '1 / span 2', column: 1 });
    expect(gridCellOf(far, 7)).toEqual({ row: '2', column: 2 });
    expect(gridCellOf(far, 1)).toEqual({ row: '1', column: 6 });
  });

  it('keeps rising pit numbers running anticlockwise for either seat', () => {
    for (const seat of [0, 1]) {
      const { left, right, top, bottom } = tableLayout(4, seat);
      const ring = [...bottom, right, ...[...top].reverse(), left];
      ring.forEach((pit, index) => {
        expect(ring[(index + 1) % ring.length]).toBe((pit + 1) % 10);
      });
    }
  });
});

describe('ô ăn quan pebbles', () => {
  it('draws one pebble a stone, inside the pit, up to a limit', () => {
    expect(pebbles(3, 0)).toEqual([]);
    expect(pebbles(3, 1)).toEqual([{ x: 50, y: 50, shade: 1 }]);
    expect(pebbles(3, 5)).toHaveLength(5);
    expect(pebbles(3, 40)).toHaveLength(MAX_PEBBLES);
    for (const pebble of pebbles(7, 12)) {
      expect(pebble.x).toBeGreaterThan(15);
      expect(pebble.x).toBeLessThan(85);
      expect(pebble.y).toBeGreaterThan(15);
      expect(pebble.y).toBeLessThan(85);
    }
  });

  it('is the same every time', () => {
    expect(pebbles(4, 6)).toEqual(pebbles(4, 6));
  });
});

describe('ô ăn quan replay', () => {
  const move: OAnQuanMove = {
    playerId: 'p1',
    pit: 3,
    direction: 'ccw',
    before: { pits: [0, 0, 0, 2, 0, 0, 6, 0, 0, 0, 0, 0], quan: [true, true] },
    steps: [
      { type: 'PICKUP', pit: 3, count: 2 },
      { type: 'SOW', pit: 4 },
      { type: 'SOW', pit: 5 },
      { type: 'CAPTURE', pit: 6, dan: 6, quan: true },
    ],
    capturedDan: 6,
    capturedQuan: 1,
    scatter: null,
  };

  it('shows the board after each step, with what is left in hand', () => {
    const frames = framesOf(move, 5);
    expect(frames.map((frame) => [frame.kind, frame.pit, frame.hand])).toEqual([
      ['PICKUP', 3, 2],
      ['SOW', 4, 1],
      ['SOW', 5, 0],
      ['CAPTURE', 6, 0],
    ]);
    expect(frames.every((frame) => frame.playerId === 'p1')).toBe(true);
    expect(frames.map((frame) => frame.taken)).toEqual([null, null, null, { dan: 6, quan: true }]);
    expect(frames[0]?.pits).toEqual([0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0]);
    expect(frames[2]?.pits).toEqual([0, 0, 0, 0, 1, 1, 6, 0, 0, 0, 0, 0]);
    expect(frames[2]?.quan).toEqual([true, true]);
    expect(frames[3]?.pits).toEqual([0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    expect(frames[3]?.quan).toEqual([true, false]);
  });

  it('leaves the move it was given alone', () => {
    framesOf(move, 5);
    expect(move.before.pits).toEqual([0, 0, 0, 2, 0, 0, 6, 0, 0, 0, 0, 0]);
    expect(move.before.quan).toEqual([true, true]);
  });

  it('plays every step slowly, lingering on lifting and taking', () => {
    expect(stepDelay('SOW')).toBe(500);
    expect(stepDelay('PICKUP')).toBeGreaterThan(stepDelay('SOW'));
    expect(stepDelay('CAPTURE')).toBeGreaterThan(stepDelay('SOW'));
  });
});
