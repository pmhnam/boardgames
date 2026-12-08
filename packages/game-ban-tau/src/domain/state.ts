import type { ShipPlacement } from './actions.js';

export type BanTauPhase = 'PLACING' | 'FIRING' | 'FINISHED';

export interface Cell {
  row: number;
  col: number;
}

export type ShotResult = 'MISS' | 'HIT' | 'SUNK';

export interface LastShot {
  playerId: string;
  row: number;
  col: number;
  result: ShotResult;
  /** The length of the ship that was hit, when one was. */
  shipLength: number | null;
}

/** The rules a match is played by, copied from the config and the room's settings at setup. */
export interface BanTauRules {
  boardSize: number;
  /** Ship lengths, in the order every fleet lists its ships. */
  fleet: number[];
  /** Whether a hit earns another shot. */
  hitShootsAgain: boolean;
}

export interface BanTauState extends BanTauRules {
  id: string;
  engineVersion: number;
  phase: BanTauPhase;

  /** Seat order. */
  playerIds: string[];
  startingPlayerId: string;

  /** Each seat's hidden fleet, by seat; null until that player has placed it. */
  fleets: (ShipPlacement[] | null)[];
  /** The squares each seat has fired at, by the shooter's seat, in order. */
  shots: Cell[][];

  turn: {
    /** Goes up each time the turn passes. */
    number: number;
    activePlayerId: string;
  };

  lastShot: LastShot | null;
  /** The player who sank the other's whole fleet. */
  winnerPlayerIds: string[];
}
