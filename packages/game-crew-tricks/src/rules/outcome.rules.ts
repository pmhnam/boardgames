import type { CrewTricksState, Outcome } from '../domain/state.js';
import { getTaskStatus, getTask } from './task.rules.js';

/**
 * The team loses the moment one task fails and wins the moment all are done. Null while the
 * match is still open either way.
 */
export function getOutcome(state: CrewTricksState): Outcome | null {
  let open = false;
  for (const playerId of state.seatOrder) {
    for (const taskId of state.players[playerId]?.taskIds ?? []) {
      const task = getTask(state, taskId);
      if (!task) continue;
      const status = getTaskStatus(state, playerId, task);
      if (status === 'FAILED') return { result: 'LOST', failedTaskId: taskId };
      if (status === 'OPEN') open = true;
    }
  }
  return open ? null : { result: 'WON', failedTaskId: null };
}

/** Settles a match that a change has just won or lost. Changes the draft it is given. */
export function settle(draft: CrewTricksState): void {
  const outcome = getOutcome(draft);
  if (!outcome) return;
  draft.outcome = outcome;
  draft.phase = 'FINISHED';
  draft.draft = null;
}
