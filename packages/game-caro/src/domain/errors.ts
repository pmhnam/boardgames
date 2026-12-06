import { CommonRuleCodes } from '@bgp/game-core';

export const CaroRuleCodes = {
  ...CommonRuleCodes,
  InvalidPosition: 'INVALID_POSITION',
  CellOccupied: 'CELL_OCCUPIED',
} as const;
