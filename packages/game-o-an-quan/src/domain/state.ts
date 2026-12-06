import type { Direction } from './board.js';

export type OAnQuanPhase = 'PLAYING' | 'FINISHED';

/** Why the match ended: both quan pits were emptied, or the turn limit was reached. */
export type OAnQuanEndReason = 'QUAN_GONE' | 'TURN_LIMIT';

/** The rules a match is played by, copied from the config and the room's settings at setup. */
export interface OAnQuanRules {
  cellsPerSide: number;
  quanValue: number;
  quanNonMinDan: number;
  quanNonRule: boolean;
  maxTurns: number;
}

export interface OAnQuanBoard {
  /** Dân in each pit, by ring index. */
  pits: number[];
  /** Whether the quan stone is still in the left and the right quan pit. */
  quan: boolean[];
}

/** What each seat has taken, by seat. */
export interface OAnQuanTallies {
  capturedDan: number[];
  capturedQuan: number[];
  /** Dân borrowed to refill an empty side, taken off the score. */
  borrowed: number[];
}

/**
 * Everything the rules need to play a turn. Both the state and a player's view carry it, so a
 * bot can look ahead from its view alone.
 */
export interface OAnQuanPosition extends OAnQuanRules, OAnQuanBoard, OAnQuanTallies {
  turnNumber: number;
  activeSeat: number;
  endReason: OAnQuanEndReason | null;
}

/** One thing that happened during a move, in order, for the table to replay. */
export type OAnQuanStep =
  | { type: 'PICKUP'; pit: number; count: number }
  | { type: 'SOW'; pit: number }
  | { type: 'CAPTURE'; pit: number; dan: number; quan: boolean };

export interface OAnQuanScatter {
  playerId: string;
  /** Dân put back from the player's own captures. */
  paid: number;
  /** Dân borrowed because the captures did not cover it. */
  borrowed: number;
}

export interface OAnQuanMove {
  playerId: string;
  pit: number;
  direction: Direction;
  /** The board before the move. */
  before: OAnQuanBoard;
  steps: OAnQuanStep[];
  capturedDan: number;
  capturedQuan: number;
  /** Set when the next player's side was empty and had to be refilled. */
  scatter: OAnQuanScatter | null;
}

export interface OAnQuanState extends OAnQuanRules, OAnQuanBoard, OAnQuanTallies {
  id: string;
  engineVersion: number;
  phase: OAnQuanPhase;

  /** Seat order: seat 0 owns pits 1..c, seat 1 owns c+2..2c+1. */
  playerIds: string[];
  startingPlayerId: string;

  turn: {
    number: number;
    activePlayerId: string;
  };

  lastMove: OAnQuanMove | null;

  /** One player, or none for a draw. */
  winnerPlayerIds: string[];
  endReason: OAnQuanEndReason | null;
}
