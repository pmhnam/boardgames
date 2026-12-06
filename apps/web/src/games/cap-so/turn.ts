import type { CapSoView } from '@bgp/game-cap-so';

export function awaitsCapSoViewer(view: CapSoView, viewerPlayerId: string): boolean {
  return view.phase === 'PLAYING' && view.activePlayerId === viewerPlayerId;
}
