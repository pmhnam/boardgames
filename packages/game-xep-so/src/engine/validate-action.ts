import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { XepSoAction } from '../domain/actions.js';
import { XepSoRuleCodes, type XepSoRuleCode } from '../domain/errors.js';
import type { XepSoState } from '../domain/state.js';
import { validatePlay } from '../rules/play.rules.js';
import { isPast } from '../rules/turn.rules.js';

const OK: GameValidationResult = { valid: true };

function refuse(code: XepSoRuleCode, message: string): GameValidationResult {
  return { valid: false, code, message };
}

export function validateAction(
  state: Readonly<XepSoState>,
  action: Readonly<XepSoAction>,
  context: GameActionContext,
): GameValidationResult {
  if (state.ending !== null) return refuse(XepSoRuleCodes.GameNotPlaying, 'The game is over.');
  if (context.actorPlayerId !== state.activePlayerId) {
    return refuse(XepSoRuleCodes.NotYourTurn, 'It is not your turn.');
  }

  const timeUp = state.turnDeadline !== null && isPast(context.now, state.turnDeadline);
  if (action.type === 'TIMEOUT') {
    return timeUp ? OK : refuse(XepSoRuleCodes.NotDue, 'There is still time left.');
  }
  if (timeUp) return refuse(XepSoRuleCodes.TimeUp, 'Your time is up.');

  switch (action.type) {
    case 'PLAY':
      return validatePlay(state, context.actorPlayerId, action.table);
    case 'DRAW':
      return state.pool.length > 0
        ? OK
        : refuse(XepSoRuleCodes.PoolEmpty, 'There are no tiles left to draw.');
    case 'PASS':
      return state.pool.length === 0
        ? OK
        : refuse(XepSoRuleCodes.PoolNotEmpty, 'Draw a tile instead of passing.');
  }
}
