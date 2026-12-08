import { createSeededRandom, GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { CapSoAction } from '../domain/actions.js';
import type { CapSoLastMove, CapSoState } from '../domain/state.js';
import { appendRows } from '../rules/add.rules.js';
import { isFinished, winnersOf } from '../rules/outcome.rules.js';
import { nextPlayerId } from '../rules/turn.rules.js';
import { validateAction } from './validate-action.js';

/** Ends the turn: passes it on, or finishes the match if nothing more can happen. */
function endTurn(state: CapSoState, playerId: string, lastMove: CapSoLastMove): CapSoState {
  const moved: CapSoState = { ...state, lastMove, moveCount: state.moveCount + 1 };
  if (isFinished(moved.cells, moved.columns, moved.addsLeft)) {
    return {
      ...moved,
      phase: 'FINISHED',
      winnerPlayerIds: winnersOf(moved.playerIds, moved.scores),
    };
  }
  return { ...moved, activePlayerId: nextPlayerId(moved.playerIds, playerId) };
}

export function applyAction(
  state: CapSoState,
  action: CapSoAction,
  context: GameActionContext,
): CapSoState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);
  const playerId = context.actorPlayerId;

  switch (action.type) {
    case 'TAKE_PAIR': {
      const a = Math.min(action.a, action.b);
      const b = Math.max(action.a, action.b);
      const cells = [...state.cells];
      cells[a] = null;
      cells[b] = null;
      const scores = { ...state.scores, [playerId]: (state.scores[playerId] ?? 0) + 1 };
      return endTurn({ ...state, cells, scores }, playerId, { kind: 'PAIR', playerId, a, b });
    }
    case 'ADD_NUMBERS': {
      const from = state.cells.length;
      // Keyed on the move count, so each add draws afresh and a replay draws the same numbers.
      const random = createSeededRandom(`${state.seed}:add:${state.moveCount}`);
      const cells = appendRows(state.cells, state.columns, state.addRows, state.digits, random);
      return endTurn(
        { ...state, cells, addsLeft: state.addsLeft - 1 },
        playerId,
        { kind: 'ADD', playerId, from },
      );
    }
  }
}
