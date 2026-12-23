/** What the match plays by, copied from the config and settings at setup. */
export interface XepSoRules {
  maxValue: number;
  /** Points the first tiles a player lays down must add up to. */
  openingPoints: number;
  /** What a wild left on a rack costs. */
  wildPenalty: number;
  /** Null when the room plays without a clock. */
  turnMs: number | null;
}

export type LastMove =
  | { type: 'PLAY'; playerId: string; tileIds: string[] }
  | { type: 'DRAW'; playerId: string; tileId: string; timedOut: boolean }
  | { type: 'PASS'; playerId: string; timedOut: boolean };

export interface XepSoState {
  /** Seat order. */
  playerIds: string[];
  /** Tile ids by player. Walk `playerIds`, never this record. */
  racks: Record<string, string[]>;
  /** Players who have made their opening play. */
  openedIds: string[];
  /** Tile ids set by set, each in reading order. */
  table: string[][];
  /** Tiles face down. Drawn from the end. */
  pool: string[];
  activePlayerId: string;
  turnNumber: number;
  /** ISO timestamp; null without a clock. */
  turnDeadline: string | null;
  /** Passes in a row. A whole round of them ends the game. */
  passes: number;
  lastMove: LastMove | null;
  /** How the match ended; null while it is being played. */
  ending: 'RACK_EMPTY' | 'STUCK' | null;
  rules: XepSoRules;
}
