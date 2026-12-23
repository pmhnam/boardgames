/**
 * The registered games as players see them listed: placed games first, by place, then the ones
 * nobody has placed yet (a game added since), in the order they were registered.
 */
export function sortByPosition(
  registered: readonly string[],
  positions: ReadonlyMap<string, number | null>,
): string[] {
  const place = (gameType: string) => positions.get(gameType) ?? Number.POSITIVE_INFINITY;
  // Infinity - Infinity is NaN, hence the comparison; the sort keeps ties as they were.
  return [...registered].sort((a, b) => (place(a) === place(b) ? 0 : place(a) < place(b) ? -1 : 1));
}

/** `current` with the games in `first` brought to the front, in that order. */
export function bringToFront(current: readonly string[], first: readonly string[]): string[] {
  const named = new Set(first);
  return [...first, ...current.filter((gameType) => !named.has(gameType))];
}
