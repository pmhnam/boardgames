import type { BanTauState } from '../domain/state.js';
import { hitCount } from '../rules/fire.rules.js';
import { otherSeat } from '../rules/turn.rules.js';

/** Squares of enemy ships each seat has hit, by seat. */
export function scoresOf(
  state: Pick<BanTauState, 'fleet' | 'fleets' | 'shots' | 'playerIds'>,
): number[] {
  return state.playerIds.map((_, seat) => {
    const target = state.fleets[otherSeat(seat)];
    return target ? hitCount(target, state.fleet, state.shots[seat] ?? []) : 0;
  });
}
