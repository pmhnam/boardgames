/** Take a task from the pool during the draft. */
export interface TakeTaskAction {
  type: 'TAKE_TASK';
  taskId: string;
}

export interface PlayCardAction {
  type: 'PLAY_CARD';
  cardId: string;
}

/**
 * Show the table one card from your hand. What it says about the card (highest, lowest, only
 * one of its suit) is worked out by the engine, never claimed by the player.
 */
export interface SignalAction {
  type: 'SIGNAL';
  cardId: string;
}

export type CrewTricksAction = TakeTaskAction | PlayCardAction | SignalAction;

export type CrewTricksActionType = CrewTricksAction['type'];
