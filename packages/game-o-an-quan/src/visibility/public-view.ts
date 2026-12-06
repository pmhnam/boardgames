import type { GameViewer } from '@bgp/game-core';
import type { OAnQuanEndReason, OAnQuanMove, OAnQuanPhase, OAnQuanState } from '../domain/state.js';
import { getLegalMoves, type LegalMove } from '../rules/move.rules.js';
import { seatOf } from '../rules/turn.rules.js';
import { scoresOf } from '../scoring/score.js';

export interface OAnQuanView {
  id: string;
  phase: OAnQuanPhase;
  cellsPerSide: number;
  quanValue: number;
  quanNonMinDan: number;
  quanNonRule: boolean;
  maxTurns: number;
  /** Seat order: seat 0 owns pits 1..c, seat 1 owns c+2..2c+1. */
  playerIds: string[];
  startingPlayerId: string;
  pits: number[];
  quan: boolean[];
  capturedDan: number[];
  capturedQuan: number[];
  borrowed: number[];
  /** Points so far, by seat. */
  scores: number[];
  turn: { number: number; activePlayerId: string };
  lastMove: OAnQuanMove | null;
  winnerPlayerIds: string[];
  endReason: OAnQuanEndReason | null;
  /** What the viewer may play right now. Empty unless it is the viewer's turn. */
  legalMoves: LegalMove[];
}

function copyMove(move: OAnQuanMove): OAnQuanMove {
  return {
    playerId: move.playerId,
    pit: move.pit,
    direction: move.direction,
    before: { pits: [...move.before.pits], quan: [...move.before.quan] },
    steps: move.steps.map((step) => ({ ...step })),
    capturedDan: move.capturedDan,
    capturedQuan: move.capturedQuan,
    scatter: move.scatter
      ? {
          playerId: move.scatter.playerId,
          paid: move.scatter.paid,
          borrowed: move.scatter.borrowed,
        }
      : null,
  };
}

/** Ô Ăn Quan hides nothing, but the view is still built field by field. */
export function getPublicView(state: OAnQuanState, viewer: GameViewer): OAnQuanView {
  const isActiveViewer =
    viewer.type === 'player' &&
    state.phase === 'PLAYING' &&
    state.turn.activePlayerId === viewer.playerId;

  return {
    id: state.id,
    phase: state.phase,
    cellsPerSide: state.cellsPerSide,
    quanValue: state.quanValue,
    quanNonMinDan: state.quanNonMinDan,
    quanNonRule: state.quanNonRule,
    maxTurns: state.maxTurns,
    playerIds: [...state.playerIds],
    startingPlayerId: state.startingPlayerId,
    pits: [...state.pits],
    quan: [...state.quan],
    capturedDan: [...state.capturedDan],
    capturedQuan: [...state.capturedQuan],
    borrowed: [...state.borrowed],
    scores: scoresOf(state.quanValue, state),
    turn: { number: state.turn.number, activePlayerId: state.turn.activePlayerId },
    lastMove: state.lastMove ? copyMove(state.lastMove) : null,
    winnerPlayerIds: [...state.winnerPlayerIds],
    endReason: state.endReason,
    legalMoves: isActiveViewer
      ? getLegalMoves(state.cellsPerSide, state, seatOf(state, viewer.playerId))
      : [],
  };
}
