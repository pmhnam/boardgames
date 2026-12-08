import type { Cell } from './board.js';

export type CapSoPhase = 'PLAYING' | 'FINISHED';

export type CapSoLastMove =
  | { kind: 'PAIR'; playerId: string; a: number; b: number }
  /** `from` is the index of the first number added. */
  | { kind: 'ADD'; playerId: string; from: number };

export interface CapSoState {
  id: string;
  engineVersion: number;
  phase: CapSoPhase;

  columns: number;
  /** Reading order, `columns` to a row; the last row may be partial. */
  cells: Cell[];

  /** Seat order. */
  playerIds: string[];
  /** Pairs taken. Read by key; walk `playerIds` to go through the players. */
  scores: Record<string, number>;
  activePlayerId: string;

  /** Copied from the config: the digits new numbers are drawn from. */
  digits: number[];
  /** Copied from the config: rows of new numbers each add puts on the board. */
  addRows: number;
  /** Hidden. With `moveCount`, the source of the numbers each add draws. */
  seed: string;

  /** Adds the whole table still has. */
  addsLeft: number;
  lastMove: CapSoLastMove | null;
  moveCount: number;

  winnerPlayerIds: string[];
}
