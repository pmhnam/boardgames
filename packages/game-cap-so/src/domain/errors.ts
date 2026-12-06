import { CommonRuleCodes } from '@bgp/game-core';

export const CapSoRuleCodes = {
  ...CommonRuleCodes,
  CellOutOfRange: 'CELL_OUT_OF_RANGE',
  CellEmpty: 'CELL_EMPTY',
  SameCell: 'SAME_CELL',
  NotAMatch: 'NOT_A_MATCH',
  PathBlocked: 'PATH_BLOCKED',
  NoAddsLeft: 'NO_ADDS_LEFT',
} as const;
