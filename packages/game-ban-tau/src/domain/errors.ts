import { CommonRuleCodes } from '@bgp/game-core';

export const BanTauRuleCodes = {
  ...CommonRuleCodes,
  /** Placing during the shooting, or shooting before both fleets are hidden. */
  WrongPhase: 'WRONG_PHASE',
  AlreadyPlaced: 'ALREADY_PLACED',
  /** Wrong number of ships, a ship off the board, or two ships on one square. */
  InvalidFleet: 'INVALID_FLEET',
  InvalidCell: 'INVALID_CELL',
  AlreadyFired: 'ALREADY_FIRED',
} as const;
