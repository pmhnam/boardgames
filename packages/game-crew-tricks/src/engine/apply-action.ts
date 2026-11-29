import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { CrewTricksAction } from '../domain/actions.js';
import { CrewTricksRuleCodes } from '../domain/errors.js';
import type { CrewTricksState } from '../domain/state.js';
import { settle } from '../rules/outcome.rules.js';
import { cloneState, getPlayer, seatAfter } from '../rules/players.js';
import { getSignalKind } from '../rules/signal.rules.js';
import { getTrickWinner } from '../rules/trick.rules.js';
import { validateAction } from './validate-action.js';

export function applyAction(
  state: CrewTricksState,
  action: CrewTricksAction,
  context: GameActionContext,
): CrewTricksState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);

  const draft = cloneState(state);
  const playerId = context.actorPlayerId;
  const player = getPlayer(draft, playerId);

  switch (action.type) {
    case 'TAKE_TASK': {
      const pool = (draft.draft?.pool ?? []).filter((taskId) => taskId !== action.taskId);
      player.taskIds.push(action.taskId);
      if (pool.length > 0) {
        draft.draft = { pool, playerId: seatAfter(draft, playerId) };
      } else {
        draft.draft = null;
        draft.phase = 'PLAYING';
        // A task can be settled before a card is played: one asking for more tricks than
        // the hands hold, say.
        settle(draft);
      }
      return draft;
    }

    case 'SIGNAL': {
      const kind = getSignalKind(draft, playerId, action.cardId);
      if (kind === null) {
        throw new GameRuleError(CrewTricksRuleCodes.SignalCardNotAllowed, 'Not a signal.');
      }
      player.signal = { cardId: action.cardId, kind, trickNumber: draft.tricks.length };
      return draft;
    }

    case 'PLAY_CARD': {
      player.hand = player.hand.filter((cardId) => cardId !== action.cardId);
      draft.trick.plays.push({ playerId, cardId: action.cardId });
      if (draft.trick.plays.length === draft.seatOrder.length) {
        const winnerId = getTrickWinner(draft, draft.trick.plays);
        draft.tricks.push({
          leaderId: draft.trick.leaderId,
          winnerId,
          plays: draft.trick.plays,
        });
        draft.trick = { leaderId: winnerId, plays: [] };
        settle(draft);
      }
      return draft;
    }
  }
}
