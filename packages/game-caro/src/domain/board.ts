export interface Position {
  row: number;
  col: number;
}

/** null = empty, otherwise the id of the player whose stone it is. */
export type Cell = string | null;

/** The four lines a row can run along: across, down, and the two diagonals. */
export const DIRECTIONS: readonly Position[] = [
  { row: 0, col: 1 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
  { row: 1, col: -1 },
];

export function isInsideBoard(size: number, position: Position): boolean {
  return (
    Number.isInteger(position.row) &&
    Number.isInteger(position.col) &&
    position.row >= 0 &&
    position.row < size &&
    position.col >= 0 &&
    position.col < size
  );
}

export function toIndex(size: number, position: Position): number {
  return position.row * size + position.col;
}

export function toPosition(size: number, index: number): Position {
  return { row: Math.floor(index / size), col: index % size };
}

export function cellAt(cells: readonly Cell[], size: number, position: Position): Cell {
  return cells[toIndex(size, position)] ?? null;
}
