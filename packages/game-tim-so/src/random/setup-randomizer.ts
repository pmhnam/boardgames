import { createSeededRandom } from '@bgp/game-core';

/** The numbers 1 to `count`, each once, in the order they sit on the sheet. */
export function scatterNumbers(seed: string, count: number): number[] {
  const numbers = Array.from({ length: count }, (_, index) => index + 1);
  return createSeededRandom(seed).shuffle(numbers);
}
