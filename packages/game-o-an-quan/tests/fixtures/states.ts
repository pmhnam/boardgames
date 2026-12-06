import { deepFreeze } from '@bgp/game-core/testing';
import type { OAnQuanBoard, OAnQuanRules, OAnQuanState } from '../../src/domain/state.js';

export const P1 = 'p1';
export const P2 = 'p2';

export const RULES: OAnQuanRules = {
  cellsPerSide: 5,
  quanValue: 10,
  quanNonMinDan: 5,
  quanNonRule: true,
  maxTurns: 300,
};

/**
 * A board from the dân in each pit, in ring order: the left quan pit, P1's five squares, the
 * right quan pit, P2's five squares. Both quan are in place unless said otherwise.
 */
export function board(pits: number[], quan: boolean[] = [true, true]): OAnQuanBoard {
  if (pits.length !== 12) throw new Error('A fixture board has 12 pits');
  return deepFreeze({ pits, quan });
}

/** A frozen state on the given board. P1 is to move unless overridden. */
export function stateFrom(
  pits: number[],
  overrides: Partial<Omit<OAnQuanState, 'pits'>> = {},
): OAnQuanState {
  return deepFreeze({
    id: 'fixture',
    engineVersion: 1,
    phase: 'PLAYING',
    ...RULES,
    playerIds: [P1, P2],
    startingPlayerId: P1,
    pits,
    quan: [true, true],
    capturedDan: [0, 0],
    capturedQuan: [0, 0],
    borrowed: [0, 0],
    turn: { number: 1, activePlayerId: P1 },
    lastMove: null,
    winnerPlayerIds: [],
    endReason: null,
    ...overrides,
  });
}

export function context(actorPlayerId: string) {
  return { actorPlayerId, requestId: 'req', now: '2000-01-01T00:00:00.000Z' };
}
