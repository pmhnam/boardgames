import type { CrewTricksState, SignalKind } from '../domain/state.js';
import { getCard, getOwingPlayerId, getPlayer } from './players.js';

/**
 * Whether the table is at a point where this player may signal: between tricks, or on their
 * own turn before they play. The second is what gives a player time to do it at an online
 * table, where the next trick can be led the instant the last one ends.
 */
export function isSignalMoment(state: CrewTricksState, playerId: string): boolean {
  if (state.phase !== 'PLAYING') return false;
  return state.trick.plays.length === 0 || getOwingPlayerId(state) === playerId;
}

/** One signal per player per match. */
export function canSignalNow(state: CrewTricksState, playerId: string): boolean {
  return isSignalMoment(state, playerId) && state.players[playerId]?.signal === null;
}

/**
 * What showing this card would tell the table, or null if the card may not be shown: it is a
 * trump, not in the hand, or sits between other cards of its suit.
 */
export function getSignalKind(
  state: CrewTricksState,
  playerId: string,
  cardId: string,
): SignalKind | null {
  const hand = getPlayer(state, playerId).hand;
  const card = state.cards[cardId];
  if (!card || !hand.includes(cardId) || card.suit === state.setup.trump.id) return null;

  const ranks = hand
    .map((id) => getCard(state, id))
    .filter((other) => other.suit === card.suit)
    .map((other) => other.rank);
  if (ranks.length === 1) return 'ONLY';
  if (card.rank === Math.max(...ranks)) return 'HIGHEST';
  if (card.rank === Math.min(...ranks)) return 'LOWEST';
  return null;
}

/** The cards a player could signal right now, in hand order. */
export function getSignalCardIds(state: CrewTricksState, playerId: string): string[] {
  if (!canSignalNow(state, playerId)) return [];
  return getPlayer(state, playerId).hand.filter(
    (cardId) => getSignalKind(state, playerId, cardId) !== null,
  );
}
