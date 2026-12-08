import type { Cell, Position } from './board.js';

export type CaroPhase = 'PLAYING' | 'FINISHED';

export interface CaroMove {
  playerId: string;
  position: Position;
}

export interface CaroState {
  id: string;
  engineVersion: number;
  phase: CaroPhase;

  size: number;
  winLength: number;
  blockedEndsRule: boolean;

  /** Seat order. */
  playerIds: string[];
  /** Plays X; the other player plays O. */
  startingPlayerId: string;

  /** Row-major, length size * size. */
  cells: Cell[];

  turn: {
    number: number;
    activePlayerId: string;
  };

  lastMove: CaroMove | null;

  /** One player, or none for a draw. */
  winnerPlayerIds: string[];
  /** The stones of the row that won, in order along the line. */
  winningLine: Position[] | null;
  /** Set when the match ended because this player gave up. */
  resignedPlayerId: string | null;
}
