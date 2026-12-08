import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { CaroAction } from '../domain/actions.js';
import { toIndex } from '../domain/board.js';
import type { CaroState } from '../domain/state.js';
import { getOpponentId } from '../rules/turn.rules.js';
import { findWinningLine } from '../rules/win.rules.js';
import { validateAction } from './validate-action.js';

export function applyAction(
  state: CaroState,
  action: CaroAction,
  context: GameActionContext,
): CaroState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);

  const playerId = context.actorPlayerId;
  if (action.type === 'RESIGN') {
    return {
      ...state,
      phase: 'FINISHED',
      winnerPlayerIds: [getOpponentId(state, playerId)],
      resignedPlayerId: playerId,
    };
  }
  const position = { row: action.position.row, col: action.position.col };
  const cells = [...state.cells];
  cells[toIndex(state.size, position)] = playerId;
  const placed: CaroState = { ...state, cells, lastMove: { playerId, position } };

  const winningLine = findWinningLine(
    placed,
    position,
    playerId,
    state.winLength,
    state.blockedEndsRule,
  );
  if (winningLine) {
    return { ...placed, phase: 'FINISHED', winnerPlayerIds: [playerId], winningLine };
  }
  if (cells.every((cell) => cell !== null)) {
    return { ...placed, phase: 'FINISHED', winnerPlayerIds: [] };
  }
  return {
    ...placed,
    turn: { number: state.turn.number + 1, activePlayerId: getOpponentId(state, playerId) },
  };
}
