import type { CrewTricksView } from '@bgp/game-crew-tricks';

/** Their turn to take a task or play a card. A signal is never owed. */
export function awaitsCrewTricksViewer(view: CrewTricksView): boolean {
  return view.phase !== 'FINISHED' && (view.me?.legal.prompt ?? null) !== null;
}
