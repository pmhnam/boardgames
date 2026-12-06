import { countClaims } from '../scoring/score.js';

/** The number everyone is looking for, or null once every number is circled. */
export function nextNumber(owners: readonly (string | null)[]): number | null {
  const index = owners.indexOf(null);
  return index === -1 ? null : index + 1;
}

/** The match ends when the last number is circled. */
export function isFinished(owners: readonly (string | null)[]): boolean {
  return nextNumber(owners) === null;
}

/** Everyone tied on the most numbers. */
export function winnersOf(
  playerIds: readonly string[],
  owners: readonly (string | null)[],
): string[] {
  const scores = countClaims(playerIds, owners);
  const best = Math.max(...playerIds.map((playerId) => scores[playerId] ?? 0));
  return playerIds.filter((playerId) => (scores[playerId] ?? 0) === best);
}
