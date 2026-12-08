import type { GameActionContext } from '@bgp/game-core';
import { deepFreeze } from '@bgp/game-core/testing';
import type { Cell } from '../../src/domain/board.js';
import type { CapSoState } from '../../src/domain/state.js';

export const P1 = 'p1';
export const P2 = 'p2';

/** Cells from rows of characters: a digit, or `.` for a cleared cell. The last row may be short. */
export function cellsFrom(rows: string[]): Cell[] {
  return rows.flatMap((row) => [...row].map((char) => (char === '.' ? null : Number(char))));
}

/** A frozen two-player state; `columns` defaults to the width of the first row. */
export function stateFromRows(
  rows: string[],
  overrides: Partial<Omit<CapSoState, 'cells'>> = {},
): CapSoState {
  return deepFreeze({
    id: 'fixture',
    engineVersion: 2,
    phase: 'PLAYING',
    columns: rows[0]?.length ?? 9,
    cells: cellsFrom(rows),
    playerIds: [P1, P2],
    scores: { [P1]: 0, [P2]: 0 },
    activePlayerId: P1,
    digits: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    addRows: 2,
    seed: 'fixture-seed',
    addsLeft: 3,
    lastMove: null,
    moveCount: 0,
    winnerPlayerIds: [],
    ...overrides,
  });
}

/** Index of (row, col) on a board `columns` wide. */
export function at(columns: number, row: number, col: number): number {
  return row * columns + col;
}

export function context(playerId: string): GameActionContext {
  return { actorPlayerId: playerId, requestId: 'r', now: '2000-01-01T00:00:00.000Z' };
}
