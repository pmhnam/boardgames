import { deepFreeze } from '@bgp/game-core/testing';
import type { Cell, Position } from '../../src/domain/board.js';
import type { CaroState } from '../../src/domain/state.js';

export const P1 = 'p1';
export const P2 = 'p2';

/**
 * Builds a frozen state from an ASCII board: `.` empty, `1`/`2` stones. P1 is to move and
 * plays X unless overridden.
 */
export function stateFromBoard(
  rows: string[],
  overrides: Partial<Omit<CaroState, 'cells' | 'size'>> = {},
): CaroState {
  const size = rows.length;
  const cells: Cell[] = rows.flatMap((row) =>
    [...row].map((char) => (char === '1' ? P1 : char === '2' ? P2 : null)),
  );
  return deepFreeze({
    id: 'fixture',
    engineVersion: 1,
    phase: 'PLAYING',
    size,
    winLength: 5,
    blockedEndsRule: true,
    playerIds: [P1, P2],
    startingPlayerId: P1,
    cells,
    turn: { number: 1, activePlayerId: P1 },
    lastMove: null,
    winnerPlayerIds: [],
    winningLine: null,
    resignedPlayerId: null,
    ...overrides,
  });
}

/** A 9×9 board with `row` placed on line `index` (padded with `.`), the rest empty. */
export function boardWithRow(row: string, index = 4): string[] {
  return Array.from({ length: 9 }, (_, line) =>
    line === index ? row.padEnd(9, '.') : '.........',
  );
}

export function at(row: number, col: number): Position {
  return { row, col };
}

export function context(actorPlayerId: string) {
  return { actorPlayerId, requestId: 'req', now: '2000-01-01T00:00:00.000Z' };
}
