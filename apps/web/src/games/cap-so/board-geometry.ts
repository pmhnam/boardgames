/**
 * Where things sit on the board, for drawing it and moving round it. None of this says whether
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

export type BoardKey =
  'ArrowLeft' | 'ArrowRight' | 'ArrowUp' | 'ArrowDown' | 'Home' | 'End' | 'PageUp' | 'PageDown';

const BOARD_KEYS: ReadonlySet<string> = new Set<BoardKey>([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

export function isBoardKey(key: string): key is BoardKey {
  return BOARD_KEYS.has(key);
}

/**
 * Where focus goes from `index` on a key. Left and right stay in the row; up and down stay in the
 * column, stopping at the last cell of a short last row; Home and End go to the ends of the row,
 * Page Up and Page Down to the first and last rows.
 */
export function moveFocus(index: number, key: BoardKey, columns: number, count: number): number {
  if (count <= 0) return 0;
  const { row, col } = rowCol(index, columns);
  const rowStart = row * columns;
  const rowEnd = Math.min(rowStart + columns, count) - 1;
  const lastRow = Math.floor((count - 1) / columns);
  const inColumn = (r: number) => Math.min(r * columns + col, count - 1);
  switch (key) {
    case 'ArrowLeft':
      return Math.max(rowStart, index - 1);
    case 'ArrowRight':
      return Math.min(rowEnd, index + 1);
    case 'ArrowUp':
      return row === 0 ? index : inColumn(row - 1);
    case 'ArrowDown':
      return row === lastRow ? index : inColumn(row + 1);
    case 'Home':
      return rowStart;
    case 'End':
      return rowEnd;
    case 'PageUp':
      return inColumn(0);
    case 'PageDown':
      return inColumn(lastRow);
  }
}
