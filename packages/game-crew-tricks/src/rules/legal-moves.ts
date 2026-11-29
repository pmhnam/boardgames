import type { CrewTricksState } from '../domain/state.js';
import { getOwingPlayerId } from './players.js';
import { getSignalCardIds } from './signal.rules.js';
import { getTakeableTaskIds } from './task.rules.js';
import { getPlayableCardIds } from './trick.rules.js';

export type Prompt = 'TAKE_TASK' | 'PLAY_CARD';

/** What one player may do right now. The validator, the views and the bots all read this. */
export interface LegalMoves {
  /** What the match is waiting on this player for, or null when it is not their turn. */
  prompt: Prompt | null;
  taskIds: string[];
  cardIds: string[];
  /** Cards the player may signal: between tricks whoever they are, or on their own turn. */
  signalCardIds: string[];
}

export function getLegalMoves(state: CrewTricksState, playerId: string): LegalMoves {
  const moves: LegalMoves = {
    prompt: null,
    taskIds: [],
    cardIds: [],
    signalCardIds: state.players[playerId] ? getSignalCardIds(state, playerId) : [],
  };
  if (getOwingPlayerId(state) !== playerId) return moves;

  if (state.phase === 'DRAFT') {
    moves.prompt = 'TAKE_TASK';
    moves.taskIds = getTakeableTaskIds(state, playerId);
  } else {
    moves.prompt = 'PLAY_CARD';
    moves.cardIds = getPlayableCardIds(state, playerId);
  }
  return moves;
}
