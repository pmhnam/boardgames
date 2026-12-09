import type { NoiTuState } from '../domain/state.js';

export function addMs(iso: string, ms: number): string {
  return new Date(Date.parse(iso) + ms).toISOString();
}

/** Milliseconds from `from` to `to`, never below zero. */
export function msUntil(from: string, to: string): number {
  return Math.max(0, Date.parse(to) - Date.parse(from));
}

export function isEliminated(state: Readonly<NoiTuState>, playerId: string): boolean {
  return state.eliminations.some((out) => out.playerId === playerId);
}

/** Players still in, in seat order. */
export function aliveIds(state: Readonly<NoiTuState>): string[] {
  return state.playerIds.filter((id) => !isEliminated(state, id));
}

/** The next player still in after `playerId`, going round the table. */
export function nextAlive(state: Readonly<NoiTuState>, playerId: string): string {
  const seats = state.playerIds;
  const from = seats.indexOf(playerId);
  for (let step = 1; step <= seats.length; step++) {
    const candidate = seats[(from + step) % seats.length] as string;
    if (!isEliminated(state, candidate)) return candidate;
  }
  throw new Error('Nobody is left in the game');
}

/** When the time limit running now ends: the vote's while one is open, else the turn's. */
export function dueAt(state: Readonly<NoiTuState>): string {
  return state.vote ? state.vote.deadline : state.turnDeadline;
}
