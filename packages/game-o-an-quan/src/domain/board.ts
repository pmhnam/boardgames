/**
 * The pits form a ring. With `c` small squares a side:
 *
 *   0            the left quan pit
 *   1 .. c       seat 0's squares
 *   c + 1        the right quan pit
 *   c + 2 .. 2c + 1   seat 1's squares
 *
 * Seen from seat 0, with its squares along the bottom, rising indexes run anticlockwise.
 */
export type Direction = 'cw' | 'ccw';

export const DIRECTIONS: readonly Direction[] = ['ccw', 'cw'];

export const SEATS: readonly number[] = [0, 1];

export function ringSize(cellsPerSide: number): number {
  return 2 * cellsPerSide + 2;
}

export function quanPits(cellsPerSide: number): [number, number] {
  return [0, cellsPerSide + 1];
}

/** 0 for the left quan pit, 1 for the right one, -1 for a small square. */
export function quanIndexOf(cellsPerSide: number, pit: number): number {
  if (pit === 0) return 0;
  if (pit === cellsPerSide + 1) return 1;
  return -1;
}

export function isInsideRing(cellsPerSide: number, pit: number): boolean {
  return Number.isInteger(pit) && pit >= 0 && pit < ringSize(cellsPerSide);
}

/** The seat whose square this is, or -1 for a quan pit. */
export function ownerOf(cellsPerSide: number, pit: number): number {
  if (quanIndexOf(cellsPerSide, pit) !== -1) return -1;
  return pit <= cellsPerSide ? 0 : 1;
}

export function cellsOf(cellsPerSide: number, seat: number): number[] {
  const first = seat === 0 ? 1 : cellsPerSide + 2;
  return Array.from({ length: cellsPerSide }, (_, index) => first + index);
}

export function nextPit(cellsPerSide: number, pit: number, direction: Direction): number {
  const size = ringSize(cellsPerSide);
  return (pit + (direction === 'ccw' ? 1 : size - 1)) % size;
}

export function otherSeat(seat: number): number {
  return seat === 0 ? 1 : 0;
}
