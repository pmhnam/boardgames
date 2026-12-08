import type { SeededRandom } from '@bgp/game-core';
import type { Orientation, ShipPlacement } from '../domain/actions.js';
import { checkPlacement, type PlacedShip } from '../rules/fleet.rules.js';

const ATTEMPTS = 40;
const TRIES_PER_SHIP = 100;

/**
 * Lays the fleet in rows, longest ship first, each in the first row it still fits.
 * Null when that does not fit the board, which is how a config is judged unplayable.
 */
export function packFleet(lengths: readonly number[], boardSize: number): ShipPlacement[] | null {
  const used = Array.from({ length: boardSize }, () => 0);
  const placements: ShipPlacement[] = [];
  const order = lengths
    .map((length, ship) => ({ length, ship }))
    .sort((a, b) => b.length - a.length);
  for (const { length, ship } of order) {
    const row = used.findIndex((width) => width + length <= boardSize);
    if (row === -1) return null;
    placements[ship] = { row, col: used[row] as number, orientation: 'H' };
    used[row] = (used[row] as number) + length;
  }
  return placements;
}

function tryRandom(lengths: readonly number[], boardSize: number, random: FleetRandom) {
  const placed: PlacedShip[] = [];
  for (const length of lengths) {
    let found: ShipPlacement | null = null;
    for (let tries = 0; tries < TRIES_PER_SHIP && found === null; tries++) {
      const orientation: Orientation = random.int(2) === 0 ? 'H' : 'V';
      const span = boardSize - length + 1;
      const placement: ShipPlacement =
        orientation === 'H'
          ? { row: random.int(boardSize), col: random.int(span), orientation }
          : { row: random.int(span), col: random.int(boardSize), orientation };
      if (checkPlacement(placed, placement, length, boardSize) === null) found = placement;
    }
    if (found === null) return null;
    placed.push({ placement: found, length });
  }
  return placed.map((ship) => ship.placement);
}

/** All `randomFleet` draws on, so the table can hand it any source of randomness. */
export type FleetRandom = Pick<SeededRandom, 'int'>;

/** A legal fleet scattered over the board, for the table's shuffle button and for bots. */
export function randomFleet(
  lengths: readonly number[],
  boardSize: number,
  random: FleetRandom,
): ShipPlacement[] {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const placements = tryRandom(lengths, boardSize, random);
    if (placements !== null) return placements;
  }
  const packed = packFleet(lengths, boardSize);
  if (packed === null) throw new Error('The fleet does not fit on the board');
  return packed;
}
