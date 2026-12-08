import type { SeededRandom } from '@bgp/game-core';
import type { Cell } from '../domain/board.js';

/** The board with `rows` full rows of new numbers, each drawn from `digits`, on its end. */
export function appendRows(
  cells: readonly Cell[],
  columns: number,
  rows: number,
  digits: readonly number[],
  random: SeededRandom,
): Cell[] {
  const added = Array.from({ length: rows * columns }, () => random.pick(digits));
  return [...cells, ...added];
}
