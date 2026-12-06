export interface TimSoClaim {
  number: number;
  playerId: string;
}

/**
 * The next number to find, the scores, the winners and whether the match is over are all read
 * off `owners` (see `rules/` and `scoring/`), so none of them is stored.
 */
export interface TimSoState {
  id: string;
  engineVersion: number;

  columns: number;
  /** The number written in each square, reading order, `columns` to a row. */
  cells: number[];

  /** Seat order. */
  playerIds: string[];
  /** Who circled each number: `owners[n - 1]` is for the number `n`. Null until it is found. */
  owners: (string | null)[];

  lastClaim: TimSoClaim | null;
}
