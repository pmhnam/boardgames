import { TimSoRuleCodes, type TimSoView } from '@bgp/game-tim-so';

/** A race has no turns: the match waits on every player for as long as a number is left. */
export function awaitsTimSoViewer(view: TimSoView, viewerPlayerId: string): boolean {
  return view.phase === 'PLAYING' && view.playerIds.includes(viewerPlayerId);
}

/** What a claim is refused with when someone else circled the number first. */
export const TIM_SO_OVERTAKEN_RULES: readonly string[] = [TimSoRuleCodes.AlreadyClaimed];
