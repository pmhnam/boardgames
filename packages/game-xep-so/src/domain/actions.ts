/**
 * Lay tiles down and end the turn. `table` is the whole table as the player wants to leave it:
 * tiles may move between sets on the way, so only the end result is said and judged.
 */
export interface PlayAction {
  type: 'PLAY';
  /** Tile ids, set by set. */
  table: string[][];
}

/** Take a tile from the pool and end the turn. */
export interface DrawAction {
  type: 'DRAW';
}

/** End the turn without playing, once the pool is empty. */
export interface PassAction {
  type: 'PASS';
}

/** Sent by the platform when the turn's time is over: draws, or passes with an empty pool. */
export interface TimeoutAction {
  type: 'TIMEOUT';
}

export type XepSoAction = PlayAction | DrawAction | PassAction | TimeoutAction;
