import type { ShipPlacement } from '../domain/actions.js';
import type { Cell, ShotResult } from '../domain/state.js';
import { keyOf, shipCells } from './fleet.rules.js';

/** The index of the ship covering `cell`, or -1 for open water. */
export function shipAt(
  placements: readonly ShipPlacement[],
  lengths: readonly number[],
  cell: Cell,
): number {
  return placements.findIndex((placement, ship) =>
    shipCells(placement, lengths[ship] as number).some(
      (part) => part.row === cell.row && part.col === cell.col,
    ),
  );
}

/** Which ships of a fleet the shots have sunk, by ship. */
export function sunkShips(
  placements: readonly ShipPlacement[],
  lengths: readonly number[],
  shots: readonly Cell[],
): boolean[] {
  const fired = new Set(shots.map(keyOf));
  return placements.map((placement, ship) =>
    shipCells(placement, lengths[ship] as number).every((cell) => fired.has(keyOf(cell))),
  );
}

/** How many of the shots found a ship. */
export function hitCount(
  placements: readonly ShipPlacement[],
  lengths: readonly number[],
  shots: readonly Cell[],
): number {
  return shots.filter((shot) => shipAt(placements, lengths, shot) !== -1).length;
}

export function hasFiredAt(shots: readonly Cell[], cell: Cell): boolean {
  return shots.some((shot) => shot.row === cell.row && shot.col === cell.col);
}

/** What the last of `shots` did to the fleet. */
export function resultOfLastShot(
  placements: readonly ShipPlacement[],
  lengths: readonly number[],
  shots: readonly Cell[],
): { result: ShotResult; ship: number } {
  const last = shots[shots.length - 1];
  if (last === undefined) throw new Error('No shot to judge');
  const ship = shipAt(placements, lengths, last);
  if (ship === -1) return { result: 'MISS', ship };
  return { result: sunkShips(placements, lengths, shots)[ship] ? 'SUNK' : 'HIT', ship };
}
