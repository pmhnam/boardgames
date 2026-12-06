import { quanIndexOf } from '../domain/board.js';
import type { OAnQuanBoard, OAnQuanRules } from '../domain/state.js';

export function hasQuan(cellsPerSide: number, board: OAnQuanBoard, pit: number): boolean {
  const index = quanIndexOf(cellsPerSide, pit);
  return index !== -1 && board.quan[index] === true;
}

/** A pit is empty only when it holds no dân and, for a quan pit, no quan either. */
export function hasStones(cellsPerSide: number, board: OAnQuanBoard, pit: number): boolean {
  return (board.pits[pit] ?? 0) > 0 || hasQuan(cellsPerSide, board, pit);
}

/** A young quan: still in its pit with too few dân beside it to be taken. */
export function isQuanNon(rules: OAnQuanRules, board: OAnQuanBoard, pit: number): boolean {
  return (
    rules.quanNonRule &&
    hasQuan(rules.cellsPerSide, board, pit) &&
    (board.pits[pit] ?? 0) < rules.quanNonMinDan
  );
}

export function canCapture(rules: OAnQuanRules, board: OAnQuanBoard, pit: number): boolean {
  return hasStones(rules.cellsPerSide, board, pit) && !isQuanNon(rules, board, pit);
}
