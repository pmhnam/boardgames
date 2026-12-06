import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { TimSoAction } from '../domain/actions.js';
import type { TimSoState } from '../domain/state.js';
import { validateClaim } from '../rules/claim.rules.js';

export function validateAction(
  state: TimSoState,
  action: TimSoAction,
  context: GameActionContext,
): GameValidationResult {
  switch (action.type) {
    case 'CLAIM':
      return validateClaim(state, context.actorPlayerId, action.number);
  }
}
