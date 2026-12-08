/**
 * Where a number sits inside its square, so the sheet looks jotted by hand rather than typeset.
 * Decoration only: read off the square and its number, never `Math.random`, so the same sheet
 * looks the same on every render and for every player.
 */

/** The furthest a number moves off the middle of its square, as a share of the number's size. */
export const MAX_SCATTER = 0.17;

export interface Scatter {
  /** Sideways shift, a share of the number's size, within ±`MAX_SCATTER`. */
  dx: number;
  /** Up-or-down shift, a share of the number's size, within ±`MAX_SCATTER`. */
  dy: number;
}

/** A 32-bit integer hash (lowbias32), so neighbouring squares land far apart. */
function hash(input: number): number {
  let x = input >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
}

/** A share in [-1, 1] from a hash. */
function unit(h: number): number {
  return (h / 0xffffffff) * 2 - 1;
}

/** How far the number in square `index`, holding `value`, sits off the square's middle. */
export function scatter(index: number, value: number): Scatter {
  const h = hash(Math.imul(index + 1, 0x9e3779b1) ^ value);
  return {
    dx: unit(hash(h ^ 0x68e31da4)) * MAX_SCATTER,
    dy: unit(hash(h ^ 0x1b56c4e9)) * MAX_SCATTER,
  };
}
