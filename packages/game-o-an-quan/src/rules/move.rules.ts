import type { GameValidationResult } from '@bgp/game-core';
import {
  cellsOf,
  DIRECTIONS,
  isInsideRing,
  otherSeat,
  ownerOf,
  type Direction,
} from '../domain/board.js';
import { OAnQuanRuleCodes } from '../domain/errors.js';
import type { OAnQuanBoard, OAnQuanPosition, OAnQuanRules, OAnQuanStep } from '../domain/state.js';
import { areQuanPitsEmpty, sweep } from './end.rules.js';
import { needsScatter, scatter } from './scatter.rules.js';
import { sow } from './sowing.rules.js';

export interface LegalMove {
  pit: number;
  direction: Direction;
}

/** Any of the seat's squares that holds a stone may be sown either way. */
export function getLegalMoves(
  cellsPerSide: number,
  board: OAnQuanBoard,
  seat: number,
): LegalMove[] {
  return cellsOf(cellsPerSide, seat)
    .filter((pit) => (board.pits[pit] ?? 0) > 0)
    .flatMap((pit) => DIRECTIONS.map((direction) => ({ pit, direction })));
}

export function validateMove(
  rules: OAnQuanRules,
  board: OAnQuanBoard,
  seat: number,
  pit: number,
): GameValidationResult {
  if (!isInsideRing(rules.cellsPerSide, pit)) {
    return { valid: false, code: OAnQuanRuleCodes.InvalidPit, message: 'There is no such pit.' };
  }
  if (ownerOf(rules.cellsPerSide, pit) !== seat) {
    return {
      valid: false,
      code: OAnQuanRuleCodes.NotYourPit,
      message: 'You may only sow from your own squares.',
    };
  }
  if ((board.pits[pit] ?? 0) === 0) {
    return { valid: false, code: OAnQuanRuleCodes.EmptyPit, message: 'That square is empty.' };
  }
  return { valid: true };
}

export interface AdvanceResult {
  position: OAnQuanPosition;
  capturedDan: number;
  capturedQuan: number;
  /** Set when the next seat's side was empty and was refilled. */
  scatter: { seat: number; paid: number; borrowed: number } | null;
}

/**
 * Plays the active seat's move and everything that follows from it: the captures, the end of
 * the match, or the turn passing on with the next side refilled if it is empty. Assumes the
 * move is legal.
 */
export function advance(
  position: OAnQuanPosition,
  pit: number,
  direction: Direction,
  steps?: OAnQuanStep[],
): AdvanceResult {
  const c = position.cellsPerSide;
  const seat = position.activeSeat;
  const sown = sow(position, position, pit, direction, steps);

  const capturedDan = [...position.capturedDan];
  const capturedQuan = [...position.capturedQuan];
  capturedDan[seat] = (capturedDan[seat] ?? 0) + sown.capturedDan;
  capturedQuan[seat] = (capturedQuan[seat] ?? 0) + sown.capturedQuan;

  const base: OAnQuanPosition = {
    cellsPerSide: c,
    quanValue: position.quanValue,
    quanNonMinDan: position.quanNonMinDan,
    quanNonRule: position.quanNonRule,
    maxTurns: position.maxTurns,
    pits: sown.pits,
    quan: sown.quan,
    capturedDan,
    capturedQuan,
    borrowed: [...position.borrowed],
    turnNumber: position.turnNumber,
    activeSeat: seat,
    endReason: null,
  };
  const outcome = { capturedDan: sown.capturedDan, capturedQuan: sown.capturedQuan };

  const quanGone = areQuanPitsEmpty(c, sown);
  if (quanGone || position.turnNumber >= position.maxTurns) {
    const swept = sweep(c, sown.pits);
    return {
      position: {
        ...base,
        pits: swept.pits,
        capturedDan: capturedDan.map((dan, index) => dan + (swept.gathered[index] ?? 0)),
        endReason: quanGone ? 'QUAN_GONE' : 'TURN_LIMIT',
      },
      ...outcome,
      scatter: null,
    };
  }

  const next = otherSeat(seat);
  const passed: OAnQuanPosition = {
    ...base,
    turnNumber: position.turnNumber + 1,
    activeSeat: next,
  };
  if (!needsScatter(c, sown, next)) return { position: passed, ...outcome, scatter: null };

  const refilled = scatter(c, sown.pits, passed, next);
  return {
    position: { ...passed, pits: refilled.pits, ...refilled.tallies },
    ...outcome,
    scatter: { seat: next, paid: refilled.paid, borrowed: refilled.borrowed },
  };
}
