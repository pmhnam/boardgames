// Where the seats go is the same question at any round table: see `shared/seats`.
import type { SeatSpot } from '../shared/seats';

export { seatSpots, type SeatSpot } from '../shared/seats';

/** How many card backs stand for a hand: enough to tell a full hand from a thin one. */
export const MAX_FAN = 3;

export function fanSize(handCount: number): number {
  return Math.min(MAX_FAN, Math.max(0, handCount));
}

/**
 * The seat at the foot of the table, nearest whoever is looking. On the table in depth it lies
 * in front of them while the others stand facing them.
 */
export function isFrontSeat(spot: SeatSpot): boolean {
  return spot.x === 50 && spot.y > 50;
}

/** How high a pile stands on the table in depth, in cards: a full deck is not a tower. */
export const MAX_PILE_HEIGHT = 60;

export function pileHeight(count: number): number {
  return Math.min(MAX_PILE_HEIGHT, Math.max(0, count));
}
