import type { WatersView } from '@bgp/game-ban-tau';
import { describe, expect, it } from 'vitest';
import {
  bowFromGrab,
  grabOffset,
  justSunkShip,
  shotStats,
  shotsFired,
  squareOf,
  turned,
} from './board-geometry';

describe('squareOf', () => {
  it('reads a square from data attributes', () => {
    expect(squareOf('3', '7')).toEqual({ row: 3, col: 7 });
    expect(squareOf('0', '0')).toEqual({ row: 0, col: 0 });
  });

  it('is null off a cell', () => {
    expect(squareOf(undefined, '1')).toBeNull();
    expect(squareOf('', '1')).toBeNull();
    expect(squareOf('x', '1')).toBeNull();
  });
});

describe('grabOffset', () => {
  const across = { row: 2, col: 3, orientation: 'H' as const };
  const down = { row: 2, col: 3, orientation: 'V' as const };

  it('counts squares from the bow', () => {
    expect(grabOffset(across, 4, { row: 2, col: 3 })).toBe(0);
    expect(grabOffset(across, 4, { row: 2, col: 6 })).toBe(3);
    expect(grabOffset(down, 3, { row: 4, col: 3 })).toBe(2);
  });

  it('is null off the ship', () => {
    expect(grabOffset(across, 4, { row: 2, col: 7 })).toBeNull();
    expect(grabOffset(across, 4, { row: 3, col: 4 })).toBeNull();
    expect(grabOffset(down, 3, { row: 1, col: 3 })).toBeNull();
    expect(grabOffset(down, 3, { row: 3, col: 4 })).toBeNull();
  });
});

describe('bowFromGrab', () => {
  it('keeps the square held under the pointer', () => {
    expect(bowFromGrab({ row: 5, col: 5 }, 2, 'H')).toEqual({ row: 5, col: 3 });
    expect(bowFromGrab({ row: 5, col: 5 }, 2, 'V')).toEqual({ row: 3, col: 5 });
    expect(bowFromGrab({ row: 5, col: 5 }, 0, 'H')).toEqual({ row: 5, col: 5 });
  });
});

describe('turned', () => {
  it('swaps across and down about the bow', () => {
    expect(turned({ row: 1, col: 2, orientation: 'H' })).toEqual({
      row: 1,
      col: 2,
      orientation: 'V',
    });
    expect(turned({ row: 1, col: 2, orientation: 'V' }).orientation).toBe('H');
  });
});

const waters: WatersView = {
  shots: [
    { row: 0, col: 0, hit: true },
    { row: 0, col: 1, hit: true },
    { row: 5, col: 5, hit: false },
    { row: 9, col: 9, hit: false },
  ],
  ships: [{ ship: 2, length: 2, row: 0, col: 0, orientation: 'H', sunk: true }],
  sunk: [false, false, true],
};

describe('justSunkShip', () => {
  it('finds the ship the last shot sank', () => {
    const shot = { playerId: 'p', row: 0, col: 1, result: 'SUNK' as const, shipLength: 2 };
    expect(justSunkShip(waters, shot)?.ship).toBe(2);
  });

  it('is null for a hit, a miss or a shot into other waters', () => {
    expect(
      justSunkShip(waters, { playerId: 'p', row: 0, col: 1, result: 'HIT', shipLength: 2 }),
    ).toBeNull();
    expect(
      justSunkShip(waters, { playerId: 'p', row: 7, col: 7, result: 'SUNK', shipLength: 3 }),
    ).toBeNull();
    expect(justSunkShip(waters, null)).toBeNull();
  });
});

describe('shotsFired', () => {
  it('adds up the shots into every sea', () => {
    expect(shotsFired([waters, { shots: [], ships: [], sunk: [] }])).toBe(4);
  });
});

describe('shotStats', () => {
  it('counts shots, hits, accuracy and sunk ships', () => {
    expect(shotStats(waters)).toEqual({ shots: 4, hits: 2, accuracy: 50, sunk: 1 });
  });

  it('is zero before the first shot', () => {
    expect(shotStats({ shots: [], ships: [], sunk: [false] }).accuracy).toBe(0);
  });
});
