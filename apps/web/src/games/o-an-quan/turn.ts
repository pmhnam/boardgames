import type { OAnQuanView } from '@bgp/game-o-an-quan';

export function awaitsOAnQuanViewer(view: OAnQuanView, viewerPlayerId: string): boolean {
  return view.phase === 'PLAYING' && view.turn.activePlayerId === viewerPlayerId;
}
