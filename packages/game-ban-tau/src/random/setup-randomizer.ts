import { createSeededRandom } from '@bgp/game-core';

/** The seed decides only who fires first. */
export function pickStartingPlayer(seed: string, playerIds: readonly string[]): string {
  return createSeededRandom(seed).pick(playerIds);
}
