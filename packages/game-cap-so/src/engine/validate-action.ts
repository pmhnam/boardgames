import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { CapSoAction } from '../domain/actions.js';
import type { CapSoState } from '../domain/state.js';
import { validateAdd, validatePair } from '../rules/pair.rules.js';
import { validateCanAct } from '../rules/turn.rules.js';

export function validateAction(
  state: CapSoState,
  action: CapSoAction,
  context: GameActionContext,
): GameValidationResult {
  const canAct = validateCanAct(state, context.actorPlayerId);
  if (!canAct.valid) return canAct;
  switch (action.type) {
    case 'TAKE_PAIR':
      return validatePair(state, action.a, action.b);
    case 'ADD_NUMBERS':
      return validateAdd(state);
  }
}
