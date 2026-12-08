/**
 * Moving keyboard focus round a board of buttons laid out in rows: one tab stop per board, the
 * arrow keys and Home/End/Page Up/Page Down to go round it. Cells are numbered row by row.
 */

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
  const row = Math.floor(index / columns);
  const col = index % columns;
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
