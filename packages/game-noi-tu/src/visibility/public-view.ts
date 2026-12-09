import type { GameViewer } from '@bgp/game-core';
import type { NoiTuState } from '../domain/state.js';
import { isEliminated } from '../rules/turn.rules.js';
import { pendingVoterIds } from '../rules/vote.rules.js';
import { syllableToFollow } from '../rules/word.rules.js';

export interface NoiTuPlayerView {
  playerId: string;
  out: boolean;
  /** How the player went out, once they have. */
  outReason: 'TIMEOUT' | 'GIVE_UP' | null;
  /** Words this player has added to the chain. */
  words: number;
}

export interface NoiTuLinkView {
  word: string;
  /** Null for a word the game drew to start a round. */
  playerId: string | null;
  viaVote: boolean;
}

export interface NoiTuOpenVoteView {
  word: string;
  playerId: string;
  deadline: string;
  voterIds: string[];
  /** Who has voted so far. What they voted stays hidden until the vote is settled. */
  votedIds: string[];
}

export interface NoiTuSettledVoteView {
  word: string;
  playerId: string;
  accepted: boolean;
  ballots: Array<{ playerId: string; accept: boolean }>;
}

export interface NoiTuView {
  phase: 'SAYING' | 'VOTING' | 'FINISHED';
  /** Seat order. */
  players: NoiTuPlayerView[];
  chain: NoiTuLinkView[];
  /** The syllable the next word must start with. */
  syllable: string;
  speakerId: string | null;
  /** When the speaker's time runs out; it stands still while a vote is open. */
  turnDeadline: string | null;
  turnSeconds: number;
  voteSeconds: number;
  /** The speaker lost a vote this turn: only dictionary words count now. */
  dictionaryOnly: boolean;
  vote: NoiTuOpenVoteView | null;
  lastVote: NoiTuSettledVoteView | null;
  /** The operator's additions to and removals from the dictionary. */
  addedWords: string[];
  removedWords: string[];
  winnerId: string | null;
  /** What the viewer may do now. */
  legal: { say: boolean; vote: boolean; giveUp: boolean };
}

export function getPublicView(state: Readonly<NoiTuState>, viewer: GameViewer): NoiTuView {
  const finished = state.speakerId === null;
  const viewerId = viewer.type === 'player' ? viewer.playerId : null;
  const vote = state.vote;
  const canAct = viewerId !== null && !finished && !isEliminated(state, viewerId);
  const speaking = canAct && viewerId === state.speakerId;

  return {
    phase: finished ? 'FINISHED' : vote ? 'VOTING' : 'SAYING',
    players: state.playerIds.map((playerId) => {
      const out = state.eliminations.find((entry) => entry.playerId === playerId);
      return {
        playerId,
        out: out !== undefined,
        outReason: out?.reason ?? null,
        words: state.chain.filter((link) => link.playerId === playerId).length,
      };
    }),
    chain: state.chain.map((link) => ({
      word: link.word,
      playerId: link.playerId,
      viaVote: link.viaVote,
    })),
    syllable: syllableToFollow(state.chain),
    speakerId: state.speakerId,
    turnDeadline: finished ? null : state.turnDeadline,
    turnSeconds: state.rules.turnMs / 1000,
    voteSeconds: state.rules.voteMs / 1000,
    dictionaryOnly: state.dictionaryOnly,
    vote: vote
      ? {
          word: vote.word,
          playerId: vote.playerId,
          deadline: vote.deadline,
          voterIds: [...vote.voterIds],
          votedIds: vote.voterIds.filter((id) => !pendingVoterIds(vote).includes(id)),
        }
      : null,
    lastVote: state.lastVote
      ? {
          word: state.lastVote.word,
          playerId: state.lastVote.playerId,
          accepted: state.lastVote.accepted,
          ballots: state.lastVote.ballots.map((b) => ({ playerId: b.playerId, accept: b.accept })),
        }
      : null,
    addedWords: [...state.rules.addedWords],
    removedWords: [...state.rules.removedWords],
    winnerId: state.winnerId,
    legal: {
      say: speaking && !vote,
      vote: canAct && vote !== null && pendingVoterIds(vote).includes(viewerId as string),
      giveUp: speaking && !vote,
    },
  };
}
