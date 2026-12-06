import type { CaroView } from '@bgp/game-caro';

export function awaitsCaroViewer(view: CaroView, viewerPlayerId: string): boolean {
  return view.phase === 'PLAYING' && view.turn.activePlayerId === viewerPlayerId;
}
