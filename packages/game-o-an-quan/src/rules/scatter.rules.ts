import { cellsOf } from '../domain/board.js';
import type { OAnQuanBoard, OAnQuanTallies } from '../domain/state.js';

/** A player whose squares are all empty cannot move until they are refilled. */
export function needsScatter(cellsPerSide: number, board: OAnQuanBoard, seat: number): boolean {
  return cellsOf(cellsPerSide, seat).every((pit) => (board.pits[pit] ?? 0) === 0);
}

export interface ScatterResult {
  pits: number[];
  tallies: OAnQuanTallies;
  /** Dân that came out of the seat's own captures. */
  paid: number;
  /** Dân that had to be borrowed. */
  borrowed: number;
}

/**
 * Puts one dân back in each of the seat's squares. They come out of the seat's captured dân;
 * what that does not cover is borrowed and comes off the score.
 */
export function scatter(
  cellsPerSide: number,
  pits: readonly number[],
  tallies: OAnQuanTallies,
  seat: number,
): ScatterResult {
  const owned = tallies.capturedDan[seat] ?? 0;
  const paid = Math.min(owned, cellsPerSide);
  const borrowed = cellsPerSide - paid;

  const nextPits = [...pits];
  for (const pit of cellsOf(cellsPerSide, seat)) nextPits[pit] = 1;
  const capturedDan = [...tallies.capturedDan];
  capturedDan[seat] = owned - paid;
  const borrowedBySeat = [...tallies.borrowed];
  borrowedBySeat[seat] = (borrowedBySeat[seat] ?? 0) + borrowed;

  return {
    pits: nextPits,
    tallies: {
      capturedDan,
      capturedQuan: [...tallies.capturedQuan],
      borrowed: borrowedBySeat,
    },
    paid,
    borrowed,
  };
}
