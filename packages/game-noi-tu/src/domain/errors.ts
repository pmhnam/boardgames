import { CommonRuleCodes } from '@bgp/game-core';

export const NoiTuRuleCodes = {
  ...CommonRuleCodes,
  NotAPlayer: 'NOT_A_PLAYER',
  Eliminated: 'ELIMINATED',
  NotTwoSyllables: 'NOT_TWO_SYLLABLES',
  WrongStartSyllable: 'WRONG_START_SYLLABLE',
  AlreadyUsed: 'ALREADY_USED',
  WordBanned: 'WORD_BANNED',
  /** The one vote of the turn was spent and lost: only dictionary words now. */
  NotInDictionary: 'NOT_IN_DICTIONARY',
  VoteInProgress: 'VOTE_IN_PROGRESS',
  /** No vote is open: it was settled (perhaps a moment ago, by the others' ballots). */
  NoVoteOpen: 'NO_VOTE_OPEN',
  NotAVoter: 'NOT_A_VOTER',
  AlreadyVoted: 'ALREADY_VOTED',
  NotDue: 'NOT_DUE',
  /** The running time limit is over; the platform is about to settle it. */
  TimeUp: 'TIME_UP',
  GameOver: 'GAME_OVER',
} as const;

export type NoiTuRuleCode = (typeof NoiTuRuleCodes)[keyof typeof NoiTuRuleCodes];
