import { describe, expect, it } from 'vitest';
import { hidesToken, scatter, seeded } from './placement';

describe('what stands on a tile', () => {
  it('stands in the same places every time the tile is drawn', () => {
    const once = scatter(seeded('0,0'), 7, { radius: 26, gap: 8 });
    const again = scatter(seeded('0,0'), 7, { radius: 26, gap: 8 });
    expect(again).toEqual(once);
    expect(scatter(seeded('1,0'), 7, { radius: 26, gap: 8 })).not.toEqual(once);
  });

  it('stays on the tile, apart, and clear of the number token', () => {
    for (const key of ['0,0', '1,-1', '-2,1', '2,0']) {
      const spots = scatter(seeded(key), 8, { radius: 26, gap: 8, reach: 3 });
      expect(spots.length).toBeGreaterThan(3);
      for (const spot of spots) {
        expect(Math.hypot(spot.x, spot.z)).toBeLessThanOrEqual(26);
        expect(hidesToken(spot, 3)).toBe(false);
        for (const other of spots) {
          if (other !== spot) {
            expect(Math.hypot(other.x - spot.x, other.z - spot.z)).toBeGreaterThanOrEqual(8);
          }
        }
      }
    }
  });

  it('gives a crowded tile fewer rather than none or a pile', () => {
    const spots = scatter(seeded('0,0'), 200, { radius: 26, gap: 10 });
    expect(spots.length).toBeGreaterThan(5);
    expect(spots.length).toBeLessThan(40);
  });

  it('keeps the strip the token stands in, and what is in front of it', () => {
    expect(hidesToken({ x: 0, z: 10 })).toBe(true);
    expect(hidesToken({ x: 0, z: -20 })).toBe(false);
    expect(hidesToken({ x: 24, z: 10 })).toBe(false);
    expect(hidesToken({ x: 17, z: 10 }, 4)).toBe(true);
  });
});
