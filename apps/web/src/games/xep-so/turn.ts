import type { XepSoView } from '@bgp/game-xep-so';

export function awaitsXepSoViewer(view: XepSoView, viewerPlayerId: string): boolean {
  return view.phase === 'PLAYING' && view.activePlayerId === viewerPlayerId;
}
