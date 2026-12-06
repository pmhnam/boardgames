import type { Card } from './cards.js';

export const COUNT_COMPARISONS = ['EXACT', 'AT_LEAST', 'AT_MOST'] as const;
export type CountComparison = (typeof COUNT_COMPARISONS)[number];

export const RIVALS = ['CAPTAIN', 'EVERYONE'] as const;
/** Who a player's trick count is measured against: the captain, or each other player. */
export type Rival = (typeof RIVALS)[number];

export const TRICK_POSITIONS = ['FIRST', 'LAST'] as const;
export type TrickPosition = (typeof TRICK_POSITIONS)[number];

/**
 * What the holder of a task must bring about. Tasks are data: a new task of a known type is a
 * config change, not a code change.
 */
export type TaskCondition =
  /** Win every one of these cards. */
  | { type: 'WIN_CARDS'; cards: Card[] }
  /** Win no card of this suit. */
  | { type: 'WIN_NO_SUIT'; suit: string }
  /** Win no card of this rank, in any suit. */
  | { type: 'WIN_NO_RANK'; rank: number }
  | { type: 'WIN_TRICK_COUNT'; cmp: CountComparison; count: number }
  /** Win more tricks than the captain, or than each other player. */
  | { type: 'WIN_MORE_TRICKS_THAN'; who: Rival }
  | { type: 'WIN_FEWER_TRICKS_THAN'; who: Rival }
  | { type: 'WIN_TRICK_AT'; position: TrickPosition }
  /** Win a trick with a card of this rank played from your own hand. */
  | { type: 'WIN_TRICK_WITH_RANK'; rank: number };

export type TaskConditionType = TaskCondition['type'];

export interface TaskDef {
  id: string;
  /** What the task costs out of a mission's difficulty. */
  difficulty: number;
  condition: TaskCondition;
}

/** OPEN can still go either way. DONE and FAILED are final. */
export type TaskStatus = 'OPEN' | 'DONE' | 'FAILED';

/**
 * Why a task can no longer be done, in terms a table can show: the card that got away and
 * who took it, the trick that went elsewhere, the count that can no longer be reached.
 */
export type TaskFailure =
  /** A card the task needs went into somebody else's trick. */
  | { type: 'CARD_TAKEN'; card: Card; winnerId: string }
  /** The holder won a card the task forbids. */
  | { type: 'CARD_WON'; card: Card }
  | { type: 'TOO_MANY_TRICKS'; won: number }
  /** Even winning every trick left would not be enough. */
  | { type: 'TOO_FEW_TRICKS'; won: number; left: number }
  /** A rival is too far ahead to be passed in the tricks left. */
  | { type: 'CANNOT_PASS'; rivalId: string }
  /** A rival is too far behind to overtake the holder in the tricks left. */
  | { type: 'CANNOT_STAY_BELOW'; rivalId: string }
  /** The trick the task names went to somebody else. */
  | { type: 'TRICK_TAKEN'; winnerId: string }
  /** The hands ran out before the task came about. */
  | { type: 'NEVER_HAPPENED' };
