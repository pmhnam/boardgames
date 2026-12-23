import { createSeededRandom } from '@bgp/game-core';
import { allTiles, type TileCounts } from '../domain/tiles.js';

export interface RandomSetup {
  /** One per player, in seat order. */
  racks: string[][];
  /** What is left face down. Drawn from the end. */
  pool: string[];
  startingPlayerIndex: number;
}

/** All randomness in a match is decided here, up front, from the seed. */
export function randomizeSetup(input: {
  seed: string;
  playerCount: number;
  rackSize: number;
  tiles: TileCounts;
}): RandomSetup {
  const random = createSeededRandom(input.seed);
  const shuffled = random.shuffle(allTiles(input.tiles).map((tile) => tile.id));
  const { playerCount, rackSize } = input;
  return {
    racks: Array.from({ length: playerCount }, (_, seat) =>
      shuffled.slice(seat * rackSize, (seat + 1) * rackSize),
    ),
    pool: shuffled.slice(playerCount * rackSize),
    startingPlayerIndex: random.int(playerCount),
  };
}
