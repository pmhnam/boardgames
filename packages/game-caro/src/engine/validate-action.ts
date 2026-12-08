import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { CaroAction } from '../domain/actions.js';
import type { CaroState } from '../domain/state.js';
import { validatePlacement } from '../rules/placement.rules.js';
import { validateCanAct, validateCanResign } from '../rules/turn.rules.js';

export function validateAction(
  state: CaroState,
  action: CaroAction,
  context: GameActionContext,
): GameValidationResult {
  if (action.type === 'RESIGN') return validateCanResign(state, context.actorPlayerId);
  const canAct = validateCanAct(state, context.actorPlayerId);
  if (!canAct.valid) return canAct;
  return validatePlacement(state, action.position);
}
