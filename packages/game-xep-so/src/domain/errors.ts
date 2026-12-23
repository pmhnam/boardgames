import { CommonRuleCodes } from '@bgp/game-core';

export const XepSoRuleCodes = {
  ...CommonRuleCodes,
  /** A tile that is neither on the table nor on the player's rack. */
  UnknownTile: 'UNKNOWN_TILE',
  DuplicateTile: 'DUPLICATE_TILE',
  /** What is on the table stays on the table. */
  TableTileMissing: 'TABLE_TILE_MISSING',
  NothingPlayed: 'NOTHING_PLAYED',
  /** Neither a run nor a group. */
  InvalidSet: 'INVALID_SET',
  /** Until a player has opened, the table's sets are not theirs to touch. */
  OpeningTouchesTable: 'OPENING_TOUCHES_TABLE',
  OpeningTooLow: 'OPENING_TOO_LOW',
  PoolEmpty: 'POOL_EMPTY',
  /** Passing is only for when there is nothing left to draw. */
  PoolNotEmpty: 'POOL_NOT_EMPTY',
  NotDue: 'NOT_DUE',
  /** The turn's time is over; the platform is about to end it. */
  TimeUp: 'TIME_UP',
} as const;

export type XepSoRuleCode = (typeof XepSoRuleCodes)[keyof typeof XepSoRuleCodes];
