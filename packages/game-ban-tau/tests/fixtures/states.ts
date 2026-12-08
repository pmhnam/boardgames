import { deepFreeze } from '@bgp/game-core/testing';
import type { ShipPlacement } from '../../src/domain/actions.js';
import type { BanTauState, Cell } from '../../src/domain/state.js';

export const P1 = 'p1';
export const P2 = 'p2';

export const FLEET = [5, 4, 3, 3, 2];

/** Each ship in its own row from the top-left corner, all touching: (r, 0..len-1) for r = 0..4. */
export const STACKED: ShipPlacement[] = FLEET.map((_, row) => ({ row, col: 0, orientation: 'H' }));

/** Each ship in its own column from the top-left corner. */
export const STANDING: ShipPlacement[] = FLEET.map((_, col) => ({ row: 0, col, orientation: 'V' }));

/** A frozen match in the firing phase: P1 is to fire at P2's STANDING fleet. */
export function firing(overrides: Partial<BanTauState> = {}): BanTauState {
  return deepFreeze({
    id: 'fixture',
    engineVersion: 1,
    phase: 'FIRING',
    boardSize: 10,
    fleet: FLEET,
    hitShootsAgain: true,
    playerIds: [P1, P2],
    startingPlayerId: P1,
    fleets: [STACKED, STANDING],
    shots: [[], []],
    turn: { number: 1, activePlayerId: P1 },
    lastShot: null,
    winnerPlayerIds: [],
    ...overrides,
  });
}

/** A frozen match where nobody has placed a fleet yet. */
export function placing(overrides: Partial<BanTauState> = {}): BanTauState {
  return firing({ phase: 'PLACING', fleets: [null, null], ...overrides });
}

/** Every square of P2's STANDING fleet but the last of its last ship. */
export function allButOne(): Cell[] {
  const cells = FLEET.flatMap((length, col) => Array.from({ length }, (_, row) => ({ row, col })));
  return cells.slice(0, -1);
}

export function context(actorPlayerId: string) {
  return { actorPlayerId, requestId: 'req', now: '2000-01-01T00:00:00.000Z' };
}
