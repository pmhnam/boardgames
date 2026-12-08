import type { Position } from './board.js';

export interface PlaceStoneAction {
  type: 'PLACE_STONE';
  position: Position;
}

/** Give up the match: the other player wins. Allowed at any point, on either player's turn. */
export interface ResignAction {
  type: 'RESIGN';
}

export type CaroAction = PlaceStoneAction | ResignAction;
