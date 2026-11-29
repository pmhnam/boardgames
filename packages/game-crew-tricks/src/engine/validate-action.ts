import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { CrewTricksAction } from '../domain/actions.js';
import { CrewTricksRuleCodes } from '../domain/errors.js';
import type { CrewTricksState } from '../domain/state.js';
import { getLegalMoves } from '../rules/legal-moves.js';
import { getSignalKind, isSignalMoment } from '../rules/signal.rules.js';

const VALID: GameValidationResult = { valid: true };

function reject(code: string, message: string): GameValidationResult {
  return { valid: false, code, message };
}

export function validateAction(
  state: CrewTricksState,
  action: CrewTricksAction,
  context: GameActionContext,
): GameValidationResult {
  const playerId = context.actorPlayerId;
  const player = state.players[playerId];
  if (state.phase === 'FINISHED') {
    return reject(CrewTricksRuleCodes.GameNotPlaying, 'The match is over.');
  }
  if (!player) return reject(CrewTricksRuleCodes.NotYourTurn, 'You are not in this match.');

  const legal = getLegalMoves(state, playerId);

  if (action.type === 'SIGNAL') {
    // The one action open to players whose turn it is not.
    if (player.signal !== null) {
      return reject(CrewTricksRuleCodes.SignalAlreadyUsed, 'You have already signalled.');
    }
    if (!isSignalMoment(state, playerId)) {
      return reject(
        CrewTricksRuleCodes.SignalNotAllowedNow,
        'Signal between tricks, or on your turn before you play.',
      );
    }
    if (!player.hand.includes(action.cardId)) {
      return reject(CrewTricksRuleCodes.CardNotInHand, 'That card is not in your hand.');
    }
    if (getSignalKind(state, playerId, action.cardId) === null) {
      return reject(
        CrewTricksRuleCodes.SignalCardNotAllowed,
        'Signal your highest, lowest or only card of a suit, and never a trump.',
      );
    }
    return VALID;
  }

  if (legal.prompt === null) {
    return reject(CrewTricksRuleCodes.NotYourTurn, 'It is not your turn.');
  }
  if (legal.prompt !== action.type) {
    return reject(CrewTricksRuleCodes.WrongAction, `The match is waiting for ${legal.prompt}.`);
  }

  if (action.type === 'TAKE_TASK') {
    return legal.taskIds.includes(action.taskId)
      ? VALID
      : reject(CrewTricksRuleCodes.TaskNotAvailable, 'That task is not yours to take.');
  }

  if (!player.hand.includes(action.cardId)) {
    return reject(CrewTricksRuleCodes.CardNotInHand, 'That card is not in your hand.');
  }
  return legal.cardIds.includes(action.cardId)
    ? VALID
    : reject(CrewTricksRuleCodes.MustFollowSuit, 'You must follow the suit that was led.');
}
