import { CommonRuleCodes } from '@bgp/game-core';

export const TimSoRuleCodes = {
  ...CommonRuleCodes,
  NotAPlayer: 'NOT_A_PLAYER',
  NumberOutOfRange: 'NUMBER_OUT_OF_RANGE',
  AlreadyClaimed: 'ALREADY_CLAIMED',
  NotNextNumber: 'NOT_NEXT_NUMBER',
} as const;
