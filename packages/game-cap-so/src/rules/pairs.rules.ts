import type { Cell } from '../domain/board.js';
import { valuesMatch } from './match.rules.js';
import { DIRECTIONS, firstLiveFrom } from './path.rules.js';

export interface Pair {
  /** Always the smaller index. */
  a: number;
  b: number;
}

/** Every pair that may be taken now, in board order. */
export function findPairs(cells: readonly Cell[], columns: number): Pair[] {
  const pairs: Pair[] = [];
  for (let a = 0; a < cells.length; a++) {
    const value = cells[a];
    if (value === null || value === undefined) continue;
    const seen = new Set<number>();
    for (const direction of DIRECTIONS) {
      const b = firstLiveFrom(cells, columns, a, direction);
      if (b === null || seen.has(b)) continue;
      seen.add(b);
      if (valuesMatch(value, cells[b] as number)) pairs.push({ a, b });
    }
  }
  return pairs;
}

export function hasPair(cells: readonly Cell[], columns: number): boolean {
  return findPairs(cells, columns).length > 0;
}
