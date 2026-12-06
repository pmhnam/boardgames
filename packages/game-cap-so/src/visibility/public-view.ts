import type { GameViewer } from '@bgp/game-core';
import type { Cell } from '../domain/board.js';
import type { CapSoLastMove, CapSoPhase, CapSoState } from '../domain/state.js';
import { hasPair } from '../rules/pairs.rules.js';

export interface CapSoView {
  id: string;
  phase: CapSoPhase;
  columns: number;
  cells: Cell[];
  playerIds: string[];
  scores: Record<string, number>;
  activePlayerId: string;
  addsLeft: number;
  lastMove: CapSoLastMove | null;
  moveCount: number;
  winnerPlayerIds: string[];
  /** The viewer may add numbers now. */
  canAdd: boolean;
  /** Nothing on the board pairs, so the player to move has to add numbers. */
  mustAdd: boolean;
}

/**
 * Nothing is hidden in Cặp Số, but the view is still built field by field. It does not list the
 * pairs on the board: spotting them is the game.
 */
export function getPublicView(state: CapSoState, viewer: GameViewer): CapSoView {
  const playing = state.phase === 'PLAYING';
  const isActiveViewer =
    viewer.type === 'player' && playing && state.activePlayerId === viewer.playerId;
  const mustAdd = playing && !hasPair(state.cells, state.columns);
  const scores: Record<string, number> = {};
  for (const playerId of state.playerIds) scores[playerId] = state.scores[playerId] ?? 0;

  return {
    id: state.id,
    phase: state.phase,
    columns: state.columns,
    cells: [...state.cells],
    playerIds: [...state.playerIds],
    scores,
    activePlayerId: state.activePlayerId,
    addsLeft: state.addsLeft,
    lastMove: state.lastMove ? { ...state.lastMove } : null,
    moveCount: state.moveCount,
    winnerPlayerIds: [...state.winnerPlayerIds],
    canAdd: isActiveViewer && state.addsLeft > 0,
    mustAdd,
  };
}
