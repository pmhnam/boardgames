/** A number still on the board, or `null` once it has been paired away. Cleared cells keep their place. */
export type Cell = number | null;

export function rowOf(columns: number, index: number): number {
  return Math.floor(index / columns);
}

export function colOf(columns: number, index: number): number {
  return index % columns;
}
