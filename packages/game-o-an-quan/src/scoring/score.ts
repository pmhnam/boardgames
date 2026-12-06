import { SEATS } from '../domain/board.js';
import type { OAnQuanTallies } from '../domain/state.js';

/** Captured dân, plus each quan at its value, less what was borrowed. */
export function scoreOf(quanValue: number, tallies: OAnQuanTallies, seat: number): number {
  return (
    (tallies.capturedDan[seat] ?? 0) +
    (tallies.capturedQuan[seat] ?? 0) * quanValue -
    (tallies.borrowed[seat] ?? 0)
  );
}

export function scoresOf(quanValue: number, tallies: OAnQuanTallies): number[] {
  return SEATS.map((seat) => scoreOf(quanValue, tallies, seat));
}

/** The seats with the highest score: one winner, or both for a tie. */
export function leadingSeats(scores: readonly number[]): number[] {
  const best = Math.max(...scores);
  return SEATS.filter((seat) => scores[seat] === best);
}
