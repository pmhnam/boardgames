import type { Cell } from '../domain/board.js';

/** The board with every number still on it copied, in reading order, onto its end. */
export function appendRemaining(cells: readonly Cell[]): Cell[] {
  const remaining = cells.filter((cell): cell is number => cell !== null);
  return [...cells, ...remaining];
}
