import type { GameValidationResult } from '@bgp/game-core';
import { OAnQuanRuleCodes } from '../domain/errors.js';
import type {
  OAnQuanBoard,
  OAnQuanEndReason,
  OAnQuanPhase,
  OAnQuanPosition,
  OAnQuanRules,
  OAnQuanTallies,
} from '../domain/state.js';

/** What the state and a player's view have in common, and all the rules ever read. */
export interface OAnQuanTable extends OAnQuanRules, OAnQuanBoard, OAnQuanTallies {
  phase: OAnQuanPhase;
  playerIds: string[];
  turn: { number: number; activePlayerId: string };
  endReason: OAnQuanEndReason | null;
}

export function seatOf(table: Pick<OAnQuanTable, 'playerIds'>, playerId: string): number {
  return table.playerIds.indexOf(playerId);
}

export function validateCanAct(table: OAnQuanTable, playerId: string): GameValidationResult {
  if (table.phase !== 'PLAYING') {
    return {
      valid: false,
      code: OAnQuanRuleCodes.GameNotPlaying,
      message: 'The game is not in progress.',
    };
  }
  if (table.turn.activePlayerId !== playerId) {
    return { valid: false, code: OAnQuanRuleCodes.NotYourTurn, message: 'It is not your turn.' };
  }
  return { valid: true };
}

/** The table as the rules play it, built field by field. */
export function toPosition(table: OAnQuanTable): OAnQuanPosition {
  return {
    cellsPerSide: table.cellsPerSide,
    quanValue: table.quanValue,
    quanNonMinDan: table.quanNonMinDan,
    quanNonRule: table.quanNonRule,
    maxTurns: table.maxTurns,
    pits: [...table.pits],
    quan: [...table.quan],
    capturedDan: [...table.capturedDan],
    capturedQuan: [...table.capturedQuan],
    borrowed: [...table.borrowed],
    turnNumber: table.turn.number,
    activeSeat: seatOf(table, table.turn.activePlayerId),
    endReason: table.endReason,
  };
}
