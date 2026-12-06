import { createSeededRandom } from '@bgp/game-core';

/** The seed decides only who goes first (and so plays X). */
export function pickStartingPlayer(seed: string, playerIds: readonly string[]): string {
  return createSeededRandom(seed).pick(playerIds);
}
