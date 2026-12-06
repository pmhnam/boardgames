import { cellsOf, quanPits, SEATS } from '../domain/board.js';
import type { OAnQuanBoard } from '../domain/state.js';
import { hasStones } from './capture.rules.js';

/** The match is over once both quan pits hold nothing at all. */
export function areQuanPitsEmpty(cellsPerSide: number, board: OAnQuanBoard): boolean {
  return quanPits(cellsPerSide).every((pit) => !hasStones(cellsPerSide, board, pit));
}

export interface SweepResult {
  pits: number[];
  /** Dân gathered from each seat's own squares, by seat. */
  gathered: number[];
}

/** At the end each player takes the dân left in their own squares. */
export function sweep(cellsPerSide: number, pits: readonly number[]): SweepResult {
  const nextPits = [...pits];
  const gathered = SEATS.map((seat) => {
    let total = 0;
    for (const pit of cellsOf(cellsPerSide, seat)) {
      total += nextPits[pit] ?? 0;
      nextPits[pit] = 0;
    }
    return total;
  });
  return { pits: nextPits, gathered };
}
