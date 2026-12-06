import type { Direction } from './board.js';

/** Lift every stone from one of your squares and sow them one by one in a direction. */
export interface SowAction {
  type: 'SOW';
  pit: number;
  direction: Direction;
}

export type OAnQuanAction = SowAction;
