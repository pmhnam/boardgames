import { describe, expect, it } from 'vitest';
import { tableSpots } from './table-spots';

/** How far apart two spots are on a table `aspect` times as wide as tall. */
function apart(a: { x: number; y: number }, b: { x: number; y: number }, aspect: number) {
  return Math.hypot((a.x - b.x) * aspect, a.y - b.y);
}

describe('tableSpots', () => {
  it('seats nobody at a table with no seats', () => {
    expect(tableSpots(0, 0)).toEqual([]);
  });

  it('puts the first seat at the bottom when nobody at the table is watching', () => {
    expect(tableSpots(1, -1)).toEqual([{ x: 50, y: 100 }]);
    expect(tableSpots(3, 7)[0]).toEqual({ x: 50, y: 100 });
  });

  it('goes round clockwise: to the left of the bottom, over the top, and back', () => {
    expect(tableSpots(4, 0)).toEqual([
      { x: 50, y: 100 },
      { x: 0, y: 50 },
      { x: 50, y: 0 },
      { x: 100, y: 50 },
    ]);
  });

  it('turns the table so the viewer is at the bottom, keeping everyone in order', () => {
    const fromFirst = tableSpots(5, 0);
    const fromThird = tableSpots(5, 2);
    expect(fromThird[2]).toEqual({ x: 50, y: 100 });
    expect(fromThird[3]).toEqual(fromFirst[1]);
    expect(fromThird[1]).toEqual(fromFirst[4]);
  });

  it('mirrors the two sides of the table', () => {
    const spots = tableSpots(7, 0);
    for (let seat = 1; seat <= 3; seat += 1) {
      expect(spots[7 - seat]!.x).toBeCloseTo(100 - spots[seat]!.x, 1);
      expect(spots[7 - seat]!.y).toBeCloseTo(spots[seat]!.y, 1);
    }
  });

  it('keeps neighbours about as far apart at the ends of the table as along its sides', () => {
    const aspect = 2.6;
    const spots = tableSpots(16, 0, aspect);
    const gaps = spots.map((spot, index) => apart(spot, spots[(index + 1) % 16]!, aspect));
    // Chords of equal arcs: shorter where the edge turns sharply, but nowhere near bunched.
    expect(Math.min(...gaps) / Math.max(...gaps)).toBeGreaterThan(0.8);
  });
});
