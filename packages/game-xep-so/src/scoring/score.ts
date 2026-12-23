import type { XepSoRules, XepSoState } from '../domain/state.js';
import { tileOf } from '../domain/tiles.js';
import { rackOf } from '../rules/turn.rules.js';

/** What the tiles left on a rack cost. */
export function rackPoints(rack: readonly string[], rules: Readonly<XepSoRules>): number {
  return rack.reduce((sum, id) => sum + (tileOf(id).value ?? rules.wildPenalty), 0);
}

/** Whoever has the least left on their rack; more than one on a tie. */
export function winnerIds(state: Readonly<XepSoState>): string[] {
  const left = (id: string) => rackPoints(rackOf(state, id), state.rules);
  const least = Math.min(...state.playerIds.map(left));
  return state.playerIds.filter((id) => left(id) === least);
}

/**
 * Everyone else loses what they hold beyond the winner's rack, and the winner gains the total.
 * Tied winners share it, rounded down.
 */
export function finalScores(state: Readonly<XepSoState>): Record<string, number> {
  const winners = winnerIds(state);
  const least = rackPoints(rackOf(state, winners[0] as string), state.rules);
  const scores: Record<string, number> = {};
  let total = 0;
  for (const id of state.playerIds) {
    if (winners.includes(id)) continue;
    const lost = rackPoints(rackOf(state, id), state.rules) - least;
    total += lost;
    scores[id] = -lost;
  }
  for (const id of winners) scores[id] = Math.floor(total / winners.length);
  return scores;
}
