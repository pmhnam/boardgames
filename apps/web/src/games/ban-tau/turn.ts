import type { BanTauView } from '@bgp/game-ban-tau';

/** While fleets are hidden, everyone who has not hidden theirs; then whoever is firing. */
export function awaitsBanTauViewer(view: BanTauView, viewerPlayerId: string): boolean {
  const seat = view.playerIds.indexOf(viewerPlayerId);
  if (seat === -1) return false;
  if (view.phase === 'PLACING') return view.ready[seat] === false;
  return view.phase === 'FIRING' && view.turn.activePlayerId === viewerPlayerId;
}
