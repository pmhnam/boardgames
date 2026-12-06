import type { BotDecisionInput, BotStrategy } from '@bgp/game-core';
import type { CapSoAction } from '../domain/actions.js';
import { findPairs, type Pair } from '../rules/pairs.rules.js';
import type { CapSoView } from '../visibility/public-view.js';

const ADD: CapSoAction = { type: 'ADD_NUMBERS' };

function take(pair: Pair): CapSoAction {
  return { type: 'TAKE_PAIR', a: pair.a, b: pair.b };
}

/** How many pairs the next player would find after `pair` is taken. */
function pairsLeftAfter(view: CapSoView, pair: Pair): number {
  const cells = [...view.cells];
  cells[pair.a] = null;
  cells[pair.b] = null;
  return findPairs(cells, view.columns).length;
}

/**
 * Works from the seat's own view, recomputing the pairs from the board as a player would.
 * - easy: only notices about half the pairs; adds when it spots none;
 * - normal: any pair it can take, adding only when nothing pairs;
 * - hard: the pair that leaves the next player the fewest pairs.
 */
export const CapSoBot: BotStrategy<CapSoView, CapSoAction> = {
  chooseAction({ view, level, random }: BotDecisionInput<CapSoView>) {
    const pairs = findPairs(view.cells, view.columns);
    if (pairs.length === 0) return ADD;

    if (level === 'easy') {
      const noticed = pairs.filter(() => random.next() < 0.5);
      if (noticed.length > 0) return take(random.pick(noticed));
      return view.addsLeft > 0 ? ADD : take(random.pick(pairs));
    }
    if (level === 'normal') return take(random.pick(pairs));

    let best: Pair[] = [];
    let fewest = Infinity;
    for (const pair of pairs) {
      const left = pairsLeftAfter(view, pair);
      if (left < fewest) {
        fewest = left;
        best = [pair];
      } else if (left === fewest) {
        best.push(pair);
      }
    }
    return take(random.pick(best));
  },
};
