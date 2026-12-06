import { colOf, type Cell } from '../domain/board.js';

/**
 * The four ways a pair may be lined up, always walking forward from the earlier number:
 * - `reading`: along the row and on from the end of a row to the start of the next;
 * - `down`, `downRight`, `downLeft`: straight down or diagonally, never wrapping round an edge.
 */
export const DIRECTIONS = ['reading', 'down', 'downRight', 'downLeft'] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** The cell one step on from `index`, or null past the board or round its side. */
export function step(
  cellCount: number,
  columns: number,
  index: number,
  direction: Direction,
): number | null {
  const col = colOf(columns, index);
  let next: number;
  switch (direction) {
    case 'reading':
      next = index + 1;
      break;
    case 'down':
      next = index + columns;
      break;
    case 'downRight':
      if (col === columns - 1) return null;
      next = index + columns + 1;
      break;
    case 'downLeft':
      if (col === 0) return null;
      next = index + columns - 1;
      break;
  }
  return next < cellCount ? next : null;
}

/** The first number still on the board in `direction` from `index`, skipping cleared cells. */
export function firstLiveFrom(
  cells: readonly Cell[],
  columns: number,
  index: number,
  direction: Direction,
): number | null {
  let current = step(cells.length, columns, index, direction);
  while (current !== null && cells[current] === null) {
    current = step(cells.length, columns, current, direction);
  }
  return current;
}

/**
 * Whether `a` and `b` see each other: lined up across, down or diagonally with nothing but
 * cleared cells between them. Order does not matter.
 */
export function isConnected(
  cells: readonly Cell[],
  columns: number,
  a: number,
  b: number,
): boolean {
  const from = Math.min(a, b);
  const to = Math.max(a, b);
  if (from === to) return false;
  return DIRECTIONS.some((direction) => firstLiveFrom(cells, columns, from, direction) === to);
}
