import type { GameViewer } from '@bgp/game-core';
import type { Cell, Position } from '../domain/board.js';
import type { CaroMove, CaroPhase, CaroState } from '../domain/state.js';
import { getLegalPositions } from '../rules/placement.rules.js';

export interface CaroView {
  id: string;
  phase: CaroPhase;
  size: number;
  winLength: number;
  blockedEndsRule: boolean;
  playerIds: string[];
  /** Plays X. */
  startingPlayerId: string;
  cells: Cell[];
  turn: { number: number; activePlayerId: string };
  lastMove: CaroMove | null;
  winnerPlayerIds: string[];
  winningLine: Position[] | null;
  /** Set when the match ended because this player gave up. */
  resignedPlayerId: string | null;
  /** Where the viewer may play right now. Empty unless it is the viewer's turn. */
  legalPositions: Position[];
  /** Whether the viewer may give up the match now. */
  canResign: boolean;
}

/** Caro hides nothing, but the view is still built field by field. */
export function getPublicView(state: CaroState, viewer: GameViewer): CaroView {
  const isActiveViewer =
    viewer.type === 'player' &&
    state.phase === 'PLAYING' &&
    state.turn.activePlayerId === viewer.playerId;

  return {
    id: state.id,
    phase: state.phase,
    size: state.size,
    winLength: state.winLength,
    blockedEndsRule: state.blockedEndsRule,
    playerIds: [...state.playerIds],
    startingPlayerId: state.startingPlayerId,
    cells: [...state.cells],
    turn: { number: state.turn.number, activePlayerId: state.turn.activePlayerId },
    lastMove: state.lastMove
      ? { playerId: state.lastMove.playerId, position: { ...state.lastMove.position } }
      : null,
    winnerPlayerIds: [...state.winnerPlayerIds],
    winningLine: state.winningLine ? state.winningLine.map((position) => ({ ...position })) : null,
    resignedPlayerId: state.resignedPlayerId,
    legalPositions: isActiveViewer ? getLegalPositions(state) : [],
    canResign:
      viewer.type === 'player' &&
      state.phase === 'PLAYING' &&
      state.playerIds.includes(viewer.playerId),
  };
}
