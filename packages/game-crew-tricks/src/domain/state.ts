import type { Card } from './cards.js';
import type { CrewTricksSetup } from './game-config.js';

export type CrewTricksPhase = 'DRAFT' | 'PLAYING' | 'FINISHED';

export const SIGNAL_KINDS = ['HIGHEST', 'LOWEST', 'ONLY'] as const;
/** What a signalled card is among the cards of its suit in its holder's hand. */
export type SignalKind = (typeof SIGNAL_KINDS)[number];

/** The one hint a player may give in a match. True when given; the hand moves on after. */
export interface Signal {
  cardId: string;
  kind: SignalKind;
  /** How many tricks were finished when it was given. */
  trickNumber: number;
}

export interface PlayerState {
  /** Hidden. Only how many there are is public. */
  hand: string[];
  /** The tasks this player took in the draft. */
  taskIds: string[];
  signal: Signal | null;
}

export interface TrickPlay {
  playerId: string;
  cardId: string;
}

/** The trick on the table. `plays` is empty between tricks. */
export interface OpenTrick {
  leaderId: string;
  plays: TrickPlay[];
}

export interface CompletedTrick {
  leaderId: string;
  winnerId: string;
  plays: TrickPlay[];
}

/** Whose turn it is to take a task, and what is left to take. */
export interface DraftState {
  pool: string[];
  playerId: string;
}

export interface Outcome {
  result: 'WON' | 'LOST';
  /** The task that sank the team, when it lost. */
  failedTaskId: string | null;
}

/**
 * Tricks won and the standing of each task are not stored: both are read off `tricks`.
 */
export interface CrewTricksState {
  id: string;
  engineVersion: number;
  phase: CrewTricksPhase;
  /** The config this match was set up from, cut down to what its rules still need. */
  setup: CrewTricksSetup;
  /** Every card by id ("c0", "c1", ...). */
  cards: Record<string, Card>;
  seatOrder: string[];
  players: Record<string, PlayerState>;
  /** Holder of the highest trump: first to pick a task, and leads the first trick. */
  captainId: string;
  /** Null once every task has been taken. */
  draft: DraftState | null;
  trick: OpenTrick;
  tricks: CompletedTrick[];
  outcome: Outcome | null;
}
