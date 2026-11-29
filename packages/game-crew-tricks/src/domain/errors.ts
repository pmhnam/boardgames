import { CommonRuleCodes } from '@bgp/game-core';

export const CrewTricksRuleCodes = {
  ...CommonRuleCodes,
  /** The action does not belong to this phase of the match. */
  WrongAction: 'WRONG_ACTION',
  InvalidPlayerCount: 'INVALID_PLAYER_COUNT',
  TaskNotAvailable: 'TASK_NOT_AVAILABLE',
  CardNotInHand: 'CARD_NOT_IN_HAND',
  MustFollowSuit: 'MUST_FOLLOW_SUIT',
  SignalAlreadyUsed: 'SIGNAL_ALREADY_USED',
  /** Signals are given between tricks, or on your own turn before you play. */
  SignalNotAllowedNow: 'SIGNAL_NOT_ALLOWED_NOW',
  /** A trump, or a card that is neither the highest, lowest nor only one of its suit. */
  SignalCardNotAllowed: 'SIGNAL_CARD_NOT_ALLOWED',
} as const;
