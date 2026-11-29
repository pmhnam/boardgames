import type { Card } from '../domain/cards.js';
import type { CrewTricksState, TrickPlay } from '../domain/state.js';
import { getCard, getPlayer } from './players.js';

/** The suit the trick on the table was led in, or null between tricks. */
export function getLedSuit(state: CrewTricksState): string | null {
  const lead = state.trick.plays[0];
  return lead ? getCard(state, lead.cardId).suit : null;
}

/**
 * The cards a player may put on the trick: any card when leading or when holding none of the
 * suit led, otherwise only cards of that suit. Trumps follow the same rule as any suit.
 */
export function getPlayableCardIds(state: CrewTricksState, playerId: string): string[] {
  const hand = getPlayer(state, playerId).hand;
  const led = getLedSuit(state);
  if (led === null) return [...hand];
  const following = hand.filter((cardId) => getCard(state, cardId).suit === led);
  return following.length > 0 ? following : [...hand];
}

/** Whether `card` takes the trick from `best`, the card winning it so far. */
export function beats(card: Card, best: Card, trumpId: string): boolean {
  if (card.suit === best.suit) return card.rank > best.rank;
  return card.suit === trumpId;
}

/** The highest trump wins; with no trump played, the highest card of the suit led. */
export function getTrickWinner(state: CrewTricksState, plays: TrickPlay[]): string {
  const [lead, ...rest] = plays;
  if (!lead) throw new Error('A trick with no cards has no winner.');
  let winner = lead;
  for (const play of rest) {
    if (beats(getCard(state, play.cardId), getCard(state, winner.cardId), state.setup.trump.id)) {
      winner = play;
    }
  }
  return winner.playerId;
}
