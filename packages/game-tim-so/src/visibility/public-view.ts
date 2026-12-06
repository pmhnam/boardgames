import type { GameViewer } from '@bgp/game-core';
import type { TimSoClaim, TimSoState } from '../domain/state.js';
import { nextNumber, winnersOf } from '../rules/outcome.rules.js';
import { countClaims } from '../scoring/score.js';

export interface TimSoView {
  id: string;
  phase: 'PLAYING' | 'FINISHED';
  columns: number;
  cells: number[];
  playerIds: string[];
  /** `owners[n - 1]` is whoever circled `n`, or null. */
  owners: (string | null)[];
  /** The number to find now. Null once the sheet is done. */
  next: number | null;
  scores: Record<string, number>;
  lastClaim: TimSoClaim | null;
  /** Empty until the match is over. */
  winnerPlayerIds: string[];
}

/** Nothing is hidden in Tìm Số: every viewer sees the same sheet. Built field by field. */
export function getPublicView(state: TimSoState, _viewer: GameViewer): TimSoView {
  const next = nextNumber(state.owners);
  return {
    id: state.id,
    phase: next === null ? 'FINISHED' : 'PLAYING',
    columns: state.columns,
    cells: [...state.cells],
    playerIds: [...state.playerIds],
    owners: [...state.owners],
    next,
    scores: countClaims(state.playerIds, state.owners),
    lastClaim: state.lastClaim ? { ...state.lastClaim } : null,
    winnerPlayerIds: next === null ? winnersOf(state.playerIds, state.owners) : [],
  };
}
