export interface TakePairAction {
  type: 'TAKE_PAIR';
  /** Board indexes of the two numbers, in either order. */
  a: number;
  b: number;
}

/** Copies every number still on the board, in reading order, onto the end of it. */
export interface AddNumbersAction {
  type: 'ADD_NUMBERS';
}

export type CapSoAction = TakePairAction | AddNumbersAction;
