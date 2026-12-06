import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { TimSoAction } from '../domain/actions.js';
import type { TimSoState } from '../domain/state.js';
import { validateAction } from './validate-action.js';

export function applyAction(
  state: TimSoState,
  action: TimSoAction,
  context: GameActionContext,
): TimSoState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);
  const playerId = context.actorPlayerId;

  switch (action.type) {
    case 'CLAIM': {
      const owners = [...state.owners];
      owners[action.number - 1] = playerId;
      return { ...state, owners, lastClaim: { number: action.number, playerId } };
    }
  }
}
