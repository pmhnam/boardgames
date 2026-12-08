import { describe, expect, it } from 'vitest';
import { MAX_SCATTER, scatter } from './scatter';

describe('scatter', () => {
  it('gives the same square the same place every time', () => {
    expect(scatter(17, 42)).toEqual(scatter(17, 42));
    expect(scatter(0, 1)).toEqual(scatter(0, 1));
  });

  it('keeps every number within the limit, so neighbours never touch', () => {
    for (let index = 0; index < 400; index += 1) {
      const { dx, dy } = scatter(index, (index * 37) % 100);
      expect(Math.abs(dx)).toBeLessThanOrEqual(MAX_SCATTER);
      expect(Math.abs(dy)).toBeLessThanOrEqual(MAX_SCATTER);
    }
  });

  it('moves the numbers of a sheet different ways, both sides of the middle', () => {
    const places = Array.from({ length: 100 }, (_, index) => scatter(index, index + 1));
    expect(new Set(places.map((p) => `${p.dx},${p.dy}`)).size).toBe(100);
    expect(places.some((p) => p.dx > MAX_SCATTER / 2)).toBe(true);
    expect(places.some((p) => p.dx < -MAX_SCATTER / 2)).toBe(true);
    expect(places.some((p) => p.dy > MAX_SCATTER / 2)).toBe(true);
    expect(places.some((p) => p.dy < -MAX_SCATTER / 2)).toBe(true);
  });
});
