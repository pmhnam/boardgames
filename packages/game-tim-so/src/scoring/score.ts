/** How many numbers each player has circled. Every player has an entry, in seat order. */
export function countClaims(
  playerIds: readonly string[],
  owners: readonly (string | null)[],
): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const playerId of playerIds) scores[playerId] = 0;
  for (const owner of owners) {
    if (owner !== null && owner in scores) scores[owner] = (scores[owner] ?? 0) + 1;
  }
  return scores;
}
