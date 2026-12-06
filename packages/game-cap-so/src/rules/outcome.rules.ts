import type { Cell } from '../domain/board.js';
import { hasPair } from './pairs.rules.js';

/** The match ends when the board is clear, or nothing pairs and no adds are left. */
export function isFinished(cells: readonly Cell[], columns: number, addsLeft: number): boolean {
  if (cells.every((cell) => cell === null)) return true;
  return addsLeft <= 0 && !hasPair(cells, columns);
}

/** Everyone tied on the most pairs. */
export function winnersOf(
  playerIds: readonly string[],
  scores: Readonly<Record<string, number>>,
): string[] {
  const best = Math.max(...playerIds.map((playerId) => scores[playerId] ?? 0));
  return playerIds.filter((playerId) => (scores[playerId] ?? 0) === best);
}
