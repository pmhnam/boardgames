/**
 * Where things sit on the board, for drawing it. None of this says whether
 * a pair is allowed: the server judges that.
 */

export interface RowCol {
  row: number;
  col: number;
}

/** Zero-based row and column of a board index. */
export function rowCol(index: number, columns: number): RowCol {
  return { row: Math.floor(index / columns), col: index % columns };
}

/**
 * Whether two cells sit on one straight line (a row, a column or a diagonal), so a stroke drawn
 * between them reads as the pair. A pair joined from the end of one row to the start of the next
 * does not: a line across the whole board would point at the wrong numbers.
 */
export function onStraightLine(a: number, b: number, columns: number): boolean {
  const p = rowCol(a, columns);
  const q = rowCol(b, columns);
  const rows = Math.abs(p.row - q.row);
  const cols = Math.abs(p.col - q.col);
  return rows === 0 || cols === 0 || rows === cols;
}

/** The cells added by an add, as delays: each new row comes in a little after the one above. */
export function addedRowIndex(index: number, from: number, columns: number): number {
  return rowCol(index, columns).row - rowCol(from, columns).row;
}
