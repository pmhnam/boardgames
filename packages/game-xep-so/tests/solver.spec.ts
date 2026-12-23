import { createSeededRandom } from '@bgp/game-core';
import { describe, expect, it } from 'vitest';
import { solve } from '../src/bot/solver.js';
import { allTiles, type Tile } from '../src/domain/tiles.js';
import { readSet } from '../src/rules/set.rules.js';
import { ids, tiles } from './fixtures/states.js';

const one = () => 1;
const idsOf = (list: readonly Tile[]) => list.map((tile) => tile.id).sort();

function solveFor(required: string, optional: string, maxValue = 13) {
  return solve({ required: tiles(required), optional: tiles(optional), maxValue, worth: one });
}

/** The most of `optional` that fits in sets with all of `required`, by trying everything. */
function bruteForce(required: Tile[], optional: Tile[], maxValue: number): number {
  const all = [...required, ...optional];
  const must = (1 << required.length) - 1;
  const sets: number[] = [];
  for (let mask = 1; mask < 1 << all.length; mask++) {
    if (
      readSet(
        all.filter((_, at) => mask & (1 << at)),
        maxValue,
      )
    )
      sets.push(mask);
  }
  const seen = new Set<number>([0]);
  const queue = [0];
  let best = -1;
  for (let laid = queue.pop(); laid !== undefined; laid = queue.pop()) {
    if ((laid & must) === must) {
      best = Math.max(best, all.filter((_, at) => laid & (1 << at)).length - required.length);
    }
    for (const set of sets) {
      if (laid & set || seen.has(laid | set)) continue;
      seen.add(laid | set);
      queue.push(laid | set);
    }
  }
  return best;
}

describe('the solver', () => {
  it('finds a play that takes the table apart', () => {
    const found = solveFor('s3 s4 s5 s6 l6 l7 l8 l9', 'w6 p1');
    expect(idsOf(found!.used)).toEqual(ids('w6'));
  });

  it('splits one long run into two around a second copy', () => {
    const found = solveFor('s1 s2 s3 s4 s5', 's3b');
    expect(found!.used).toHaveLength(1);
    expect(found!.sets).toHaveLength(2);
  });

  it('spends wilds in runs and groups, and never leaves a required one out', () => {
    expect(solveFor('', 's4 s6 * l9 w9 *b')!.used).toHaveLength(6);
    expect(solveFor('* s5 s6', '')!.used).toHaveLength(0);
    expect(solveFor('* s5', '')).toBeNull();
  });

  it('values a wild as the number it stands for', () => {
    const found = solve({
      required: [],
      optional: tiles('s11 s12 *'),
      maxValue: 13,
      worth: (_, value) => value,
    });
    expect(found!.worth).toBe(36);
  });

  it('agrees with trying everything, and only ever lays valid sets', { timeout: 30_000 }, () => {
    const maxValue = 5;
    const deck = allTiles({ maxValue, copies: 2, wilds: 2 });
    for (let round = 0; round < 60; round++) {
      const random = createSeededRandom(`solver-${round}`);
      const picked = random.shuffle(deck).slice(0, 10);
      const required = picked.slice(0, round % 5);
      const optional = picked.slice(round % 5);
      const found = solve({ required, optional, maxValue, worth: one });
      expect(found?.used.length ?? -1, `round ${round}`).toBe(
        bruteForce(required, optional, maxValue),
      );
      if (!found) continue;
      for (const set of found.sets) expect(readSet(set, maxValue)).not.toBeNull();
      expect(idsOf(found.sets.flat())).toEqual(idsOf([...required, ...found.used]));
    }
  });
});
