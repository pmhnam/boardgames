import { DIRECTIONS, cellAt, isInsideBoard, type Cell, type Position } from '../domain/board.js';

export interface LineBoard {
  cells: readonly Cell[];
  size: number;
}

export interface Run {
  /** The player's stones along the line through the position, in order. */
  stones: Position[];
  /** What lies just past each end: 'empty', 'edge', or 'opponent'. */
  ends: [RunEnd, RunEnd];
}

export type RunEnd = 'empty' | 'edge' | 'opponent';

function step(position: Position, direction: Position, times: number): Position {
  return { row: position.row + direction.row * times, col: position.col + direction.col * times };
}

/**
 * The unbroken run of `playerId`'s stones through `position` along `direction`, treating
 * `position` itself as theirs (so it works for a stone not yet placed too).
 */
export function runThrough(
  board: LineBoard,
  position: Position,
  direction: Position,
  playerId: string,
): Run {
  const owns = (candidate: Position) =>
    isInsideBoard(board.size, candidate) && cellAt(board.cells, board.size, candidate) === playerId;
  const endAt = (candidate: Position): RunEnd => {
    if (!isInsideBoard(board.size, candidate)) return 'edge';
    return cellAt(board.cells, board.size, candidate) === null ? 'empty' : 'opponent';
  };

  let back = 1;
  while (owns(step(position, direction, -back))) back += 1;
  let forward = 1;
  while (owns(step(position, direction, forward))) forward += 1;

  const stones: Position[] = [];
  for (let offset = -(back - 1); offset < forward; offset += 1) {
    stones.push(step(position, direction, offset));
  }
  return {
    stones,
    ends: [endAt(step(position, direction, -back)), endAt(step(position, direction, forward))],
  };
}

/** Whether a run of this length and these ends wins. Longer than winLength still wins. */
export function isWinningRun(run: Run, winLength: number, blockedEndsRule: boolean): boolean {
  if (run.stones.length < winLength) return false;
  if (blockedEndsRule && run.ends[0] === 'opponent' && run.ends[1] === 'opponent') return false;
  return true;
}

/**
 * The row `playerId` completes by playing at `position`, or null. Only lines through the new
 * stone are checked: any older row would already have ended the game.
 */
export function findWinningLine(
  board: LineBoard,
  position: Position,
  playerId: string,
  winLength: number,
  blockedEndsRule: boolean,
): Position[] | null {
  for (const direction of DIRECTIONS) {
    const run = runThrough(board, position, direction, playerId);
    if (isWinningRun(run, winLength, blockedEndsRule)) return run.stones;
  }
  return null;
}
