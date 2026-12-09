import type { Ballot, OpenVote } from '../domain/state.js';

/** Accepted only with more yes than no: a tie, or no ballots at all, refuses the word. */
export function isAccepted(ballots: readonly Ballot[]): boolean {
  const yes = ballots.filter((ballot) => ballot.accept).length;
  return yes > ballots.length - yes;
}

/** Voters who have not voted yet, in seat order. */
export function pendingVoterIds(vote: Readonly<OpenVote>): string[] {
  return vote.voterIds.filter((id) => !vote.ballots.some((ballot) => ballot.playerId === id));
}
