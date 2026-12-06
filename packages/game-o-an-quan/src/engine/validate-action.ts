import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { OAnQuanAction } from '../domain/actions.js';
import type { OAnQuanState } from '../domain/state.js';
import { validateMove } from '../rules/move.rules.js';
import { seatOf, validateCanAct } from '../rules/turn.rules.js';

export function validateAction(
  state: OAnQuanState,
  action: OAnQuanAction,
  context: GameActionContext,
): GameValidationResult {
  const canAct = validateCanAct(state, context.actorPlayerId);
  if (!canAct.valid) return canAct;
  return validateMove(state, state, seatOf(state, context.actorPlayerId), action.pit);
}
