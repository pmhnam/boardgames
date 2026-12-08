/** H runs right from (row, col); V runs down. */
export type Orientation = 'H' | 'V';

export interface ShipPlacement {
  row: number;
  col: number;
  orientation: Orientation;
}

/** Hide the whole fleet at once: one placement per ship, in the order of the config's fleet. */
export interface PlaceFleetAction {
  type: 'PLACE_FLEET';
  ships: ShipPlacement[];
}

/** Fire at one square of the opponent's waters. */
export interface FireAction {
  type: 'FIRE';
  row: number;
  col: number;
}

export type BanTauAction = PlaceFleetAction | FireAction;
