import { NoiTuRuleCodes, type NoiTuView } from '@bgp/game-noi-tu';

/** Waiting on the viewer: to say a word on their turn, or to vote on someone else's. */
export function awaitsNoiTuViewer(view: NoiTuView, viewerPlayerId: string): boolean {
  if (view.phase === 'FINISHED') return false;
  if (view.vote) {
    return (
      view.vote.voterIds.includes(viewerPlayerId) && !view.vote.votedIds.includes(viewerPlayerId)
    );
  }
  return view.speakerId === viewerPlayerId;
}

/** A ballot refused because the vote was settled a moment before: the others voted, or time ran out. */
export const NOI_TU_OVERTAKEN_RULES: readonly string[] = [NoiTuRuleCodes.NoVoteOpen];
