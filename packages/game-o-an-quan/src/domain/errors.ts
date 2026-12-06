import { CommonRuleCodes } from '@bgp/game-core';

export const OAnQuanRuleCodes = {
  ...CommonRuleCodes,
  InvalidPit: 'INVALID_PIT',
  NotYourPit: 'NOT_YOUR_PIT',
  EmptyPit: 'EMPTY_PIT',
} as const;
