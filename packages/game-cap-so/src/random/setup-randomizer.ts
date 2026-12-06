import { createSeededRandom } from '@bgp/game-core';

export interface RandomSetup {
  numbers: number[];
  startingPlayerId: string;
}

export function randomizeSetup(input: {
  seed: string;
  count: number;
  digits: readonly number[];
  playerIds: readonly string[];
}): RandomSetup {
  const random = createSeededRandom(input.seed);
  const numbers = Array.from({ length: input.count }, () => random.pick(input.digits));
  const startingPlayerId = random.pick(input.playerIds);
  return { numbers, startingPlayerId };
}
