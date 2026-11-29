import { createSeededRandom } from '@bgp/game-core';
import type { Card } from '../domain/cards.js';
import { buildDeck, type CrewTricksConfig } from '../domain/game-config.js';
import type { TaskDef } from '../domain/tasks.js';

export interface RandomSetup {
  /** Every card by id. */
  cards: Record<string, Card>;
  /** One hand of card ids per seat, in seat order. */
  hands: string[][];
  /** The tasks drawn for the mission, in the order drawn. */
  tasks: TaskDef[];
}

/**
 * Everything the seed decides, all of it before the first action: the deal and the tasks.
 * The whole deck is dealt round the table from the first seat, so with a deck that does not
 * divide evenly the first seats hold one card more, which they never get to play.
 */
export function randomizeSetup(
  seed: string,
  config: CrewTricksConfig,
  playerCount: number,
  difficulty: number,
): RandomSetup {
  const random = createSeededRandom(seed);

  const deck = buildDeck(config);
  const cards: Record<string, Card> = {};
  deck.forEach((card, index) => {
    cards[`c${index}`] = { suit: card.suit, rank: card.rank };
  });

  const hands: string[][] = Array.from({ length: playerCount }, () => []);
  random.shuffle(Object.keys(cards)).forEach((cardId, index) => {
    hands[index % playerCount]?.push(cardId);
  });

  // Take tasks off a shuffled pile until they add up to the mission, passing over any that
  // would overshoot it.
  const tasks: TaskDef[] = [];
  let left = difficulty;
  for (const task of random.shuffle(config.tasks)) {
    if (left === 0) break;
    if (task.difficulty > left) continue;
    tasks.push(task);
    left -= task.difficulty;
  }

  return { cards, hands, tasks };
}
