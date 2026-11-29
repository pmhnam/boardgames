import { GameRuleError } from '@bgp/game-core';
import type { Card } from '../domain/cards.js';
import { CrewTricksRuleCodes } from '../domain/errors.js';
import type { CrewTricksState, PlayerState } from '../domain/state.js';

/** A deep copy of a state, which is plain data all the way down. */
export function cloneState<T>(value: T): T {
  if (Array.isArray(value)) return value.map(cloneState) as T;
  if (value !== null && typeof value === 'object') {
    const copy: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) copy[key] = cloneState(child);
    return copy as T;
  }
  return value;
}

export function getPlayer(state: CrewTricksState, playerId: string): PlayerState {
  const player = state.players[playerId];
  if (!player) throw new GameRuleError(CrewTricksRuleCodes.WrongAction, 'Not a player here.');
  return player;
}

export function getCard(state: CrewTricksState, cardId: string): Card {
  const card = state.cards[cardId];
  if (!card) throw new GameRuleError(CrewTricksRuleCodes.CardNotInHand, 'No such card.');
  return card;
}

/** The player sitting `steps` seats after `playerId`. */
export function seatAfter(state: CrewTricksState, playerId: string, steps = 1): string {
  const index = state.seatOrder.indexOf(playerId);
  return state.seatOrder[(index + steps) % state.seatOrder.length] ?? playerId;
}

export function countTricksWon(state: CrewTricksState, playerId: string): number {
  return state.tricks.filter((trick) => trick.winnerId === playerId).length;
}

/** The one player the match is waiting on. Signals are optional, so nobody ever owes one. */
export function getOwingPlayerId(state: CrewTricksState): string | null {
  if (state.phase === 'DRAFT') return state.draft?.playerId ?? null;
  if (state.phase !== 'PLAYING') return null;
  return seatAfter(state, state.trick.leaderId, state.trick.plays.length);
}
