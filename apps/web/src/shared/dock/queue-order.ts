/** `list` with the item at `from` taken out and put back at `to`. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  if (from < 0 || from >= next.length) return next;
  const [item] = next.splice(from, 1);
  next.splice(Math.min(Math.max(0, to), next.length), 0, item as T);
  return next;
}

/**
 * Where a row dragged to height `y` belongs, given the vertical middle of every row as it stood
 * when the drag began: past each middle it has crossed, not counting its own.
 */
export function dropIndex(middles: readonly number[], from: number, y: number): number {
  let index = 0;
  middles.forEach((middle, at) => {
    if (at !== from && y > middle) index++;
  });
  return index;
}
