import type { Position } from './board.js';

export interface PlaceStoneAction {
  type: 'PLACE_STONE';
  position: Position;
}

export type CaroAction = PlaceStoneAction;
