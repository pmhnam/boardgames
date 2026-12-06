import { sameCard, type Card } from '../domain/cards.js';
import type { CrewTricksState } from '../domain/state.js';
import type { Rival, TaskCondition, TaskDef, TaskFailure, TaskStatus } from '../domain/tasks.js';
import { countTricksWon, getCard } from './players.js';

export function getTask(state: CrewTricksState, taskId: string): TaskDef | undefined {
  return state.setup.tasks.find((task) => task.id === taskId);
}

/** Who holds a task, or null while it is still in the draft pool. */
export function getTaskHolder(state: CrewTricksState, taskId: string): string | null {
  return state.seatOrder.find((id) => state.players[id]?.taskIds.includes(taskId)) ?? null;
}

function cardsWonBy(state: CrewTricksState, playerId: string): Card[] {
  return state.tricks
    .filter((trick) => trick.winnerId === playerId)
    .flatMap((trick) => trick.plays.map((play) => getCard(state, play.cardId)));
}

function cardsWonByOthers(state: CrewTricksState, playerId: string): Card[] {
  return state.tricks
    .filter((trick) => trick.winnerId !== playerId)
    .flatMap((trick) => trick.plays.map((play) => getCard(state, play.cardId)));
}

function rivalsOf(state: CrewTricksState, playerId: string, who: Rival): string[] {
  // A captain measured against the captain is measured against themself, and cannot win.
  if (who === 'CAPTAIN') return [state.captainId];
  return state.seatOrder.filter((id) => id !== playerId);
}

function evaluate(state: CrewTricksState, playerId: string, condition: TaskCondition): TaskStatus {
  const played = state.tricks.length;
  const remaining = state.setup.trickCount - played;
  const finished = remaining <= 0;
  const own = countTricksWon(state, playerId);

  switch (condition.type) {
    case 'WIN_CARDS': {
      const mine = cardsWonBy(state, playerId);
      const theirs = cardsWonByOthers(state, playerId);
      if (condition.cards.some((card) => theirs.some((won) => sameCard(won, card)))) {
        return 'FAILED';
      }
      return condition.cards.every((card) => mine.some((won) => sameCard(won, card)))
        ? 'DONE'
        : 'OPEN';
    }

    case 'WIN_NO_SUIT':
      if (cardsWonBy(state, playerId).some((card) => card.suit === condition.suit)) {
        return 'FAILED';
      }
      return finished ? 'DONE' : 'OPEN';

    case 'WIN_NO_RANK':
      if (cardsWonBy(state, playerId).some((card) => card.rank === condition.rank)) {
        return 'FAILED';
      }
      return finished ? 'DONE' : 'OPEN';

    case 'WIN_TRICK_COUNT': {
      const { cmp, count } = condition;
      if (cmp === 'AT_LEAST') {
        if (own >= count) return 'DONE';
        return own + remaining < count ? 'FAILED' : 'OPEN';
      }
      if (own > count) return 'FAILED';
      if (cmp === 'EXACT' && own + remaining < count) return 'FAILED';
      return finished ? 'DONE' : 'OPEN';
    }

    case 'WIN_MORE_TRICKS_THAN': {
      const rivals = rivalsOf(state, playerId, condition.who).map((id) =>
        id === playerId ? own : countTricksWon(state, id),
      );
      if (rivals.some((theirs) => own + remaining <= theirs)) return 'FAILED';
      return rivals.every((theirs) => own > theirs + remaining) ? 'DONE' : 'OPEN';
    }

    case 'WIN_FEWER_TRICKS_THAN': {
      const rivals = rivalsOf(state, playerId, condition.who).map((id) =>
        id === playerId ? own : countTricksWon(state, id),
      );
      if (rivals.some((theirs) => theirs + remaining <= own)) return 'FAILED';
      return rivals.every((theirs) => own + remaining < theirs) ? 'DONE' : 'OPEN';
    }

    case 'WIN_TRICK_AT': {
      const index = condition.position === 'FIRST' ? 0 : state.setup.trickCount - 1;
      const trick = state.tricks[index];
      if (!trick) return 'OPEN';
      return trick.winnerId === playerId ? 'DONE' : 'FAILED';
    }

    case 'WIN_TRICK_WITH_RANK': {
      const done = state.tricks.some(
        (trick) =>
          trick.winnerId === playerId &&
          trick.plays.some(
            (play) =>
              play.playerId === playerId && getCard(state, play.cardId).rank === condition.rank,
          ),
      );
      return done ? 'DONE' : 'OPEN';
    }
  }
}

/**
 * Where a task stands for the player holding it, read off the tricks played so far. A task
 * is settled as early as the tricks allow, and nothing is left OPEN once the hands run out.
 */
export function getTaskStatus(state: CrewTricksState, playerId: string, task: TaskDef): TaskStatus {
  const status = evaluate(state, playerId, task.condition);
  const finished = state.tricks.length >= state.setup.trickCount;
  return status === 'OPEN' && finished ? 'FAILED' : status;
}

/**
 * Why a failed task failed, or null while it is open or done. Read off the same tricks as the
 * status, so that a table can say which card got away rather than only that the match is lost.
 */
export function getTaskFailure(
  state: CrewTricksState,
  playerId: string,
  task: TaskDef,
): TaskFailure | null {
  if (getTaskStatus(state, playerId, task) !== 'FAILED') return null;
  const { condition } = task;
  const left = Math.max(0, state.setup.trickCount - state.tricks.length);
  const own = countTricksWon(state, playerId);
  const unmet: TaskFailure = { type: 'NEVER_HAPPENED' };

  switch (condition.type) {
    case 'WIN_CARDS':
      for (const trick of state.tricks) {
        if (trick.winnerId === playerId) continue;
        for (const play of trick.plays) {
          const card = getCard(state, play.cardId);
          if (condition.cards.some((wanted) => sameCard(wanted, card))) {
            return {
              type: 'CARD_TAKEN',
              card: { suit: card.suit, rank: card.rank },
              winnerId: trick.winnerId,
            };
          }
        }
      }
      return unmet;

    case 'WIN_NO_SUIT':
    case 'WIN_NO_RANK': {
      const card = cardsWonBy(state, playerId).find((won) =>
        condition.type === 'WIN_NO_SUIT'
          ? won.suit === condition.suit
          : won.rank === condition.rank,
      );
      return card ? { type: 'CARD_WON', card: { suit: card.suit, rank: card.rank } } : unmet;
    }

    case 'WIN_TRICK_COUNT':
      return condition.cmp !== 'AT_LEAST' && own > condition.count
        ? { type: 'TOO_MANY_TRICKS', won: own }
        : { type: 'TOO_FEW_TRICKS', won: own, left };

    case 'WIN_MORE_TRICKS_THAN': {
      const rivalId = rivalsOf(state, playerId, condition.who).find(
        (id) => own + left <= countTricksWon(state, id),
      );
      return rivalId ? { type: 'CANNOT_PASS', rivalId } : unmet;
    }

    case 'WIN_FEWER_TRICKS_THAN': {
      const rivalId = rivalsOf(state, playerId, condition.who).find(
        (id) => countTricksWon(state, id) + left <= own,
      );
      return rivalId ? { type: 'CANNOT_STAY_BELOW', rivalId } : unmet;
    }

    case 'WIN_TRICK_AT': {
      const index = condition.position === 'FIRST' ? 0 : state.setup.trickCount - 1;
      const trick = state.tricks[index];
      return trick ? { type: 'TRICK_TAKEN', winnerId: trick.winnerId } : unmet;
    }

    case 'WIN_TRICK_WITH_RANK':
      return unmet;
  }
}

/**
 * The tasks a player may take from the pool. A task measured against the captain is no use
 * to the captain, who takes one only when the pool holds nothing else.
 */
export function getTakeableTaskIds(state: CrewTricksState, playerId: string): string[] {
  const pool = state.draft?.pool ?? [];
  if (playerId !== state.captainId) return [...pool];
  const useful = pool.filter((taskId) => {
    const condition = getTask(state, taskId)?.condition;
    return !(
      (condition?.type === 'WIN_MORE_TRICKS_THAN' || condition?.type === 'WIN_FEWER_TRICKS_THAN') &&
      condition.who === 'CAPTAIN'
    );
  });
  return useful.length > 0 ? useful : [...pool];
}
