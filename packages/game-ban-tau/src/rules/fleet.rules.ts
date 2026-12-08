import type { ShipPlacement } from '../domain/actions.js';
import type { Cell } from '../domain/state.js';

/** The squares a ship of `length` covers when placed at `placement`. */
export function shipCells(placement: ShipPlacement, length: number): Cell[] {
  return Array.from({ length }, (_, step) =>
    placement.orientation === 'H'
      ? { row: placement.row, col: placement.col + step }
      : { row: placement.row + step, col: placement.col },
  );
}

export function isOnBoard(cell: Cell, boardSize: number): boolean {
  return cell.row >= 0 && cell.row < boardSize && cell.col >= 0 && cell.col < boardSize;
}

/** Why a ship cannot go where it was put. Ships may touch; they may not share a square. */
export type PlacementProblem = 'OFF_BOARD' | 'OVERLAP';

export interface PlacedShip {
  placement: ShipPlacement;
  length: number;
}

/** Whether a ship of `length` may go at `placement`, next to the ships already placed. */
export function checkPlacement(
  placed: readonly PlacedShip[],
  placement: ShipPlacement,
  length: number,
  boardSize: number,
): PlacementProblem | null {
  const cells = shipCells(placement, length);
  if (!cells.every((cell) => isOnBoard(cell, boardSize))) return 'OFF_BOARD';
  const taken = new Set(
    placed.flatMap((ship) => shipCells(ship.placement, ship.length)).map(keyOf),
  );
  return cells.some((cell) => taken.has(keyOf(cell))) ? 'OVERLAP' : null;
}

export type FleetCheck =
  { ok: true } | { ok: false; problem: 'COUNT' | PlacementProblem; ship: number | null };

/** Whether `placements` hides exactly the fleet `lengths` on the board. */
export function checkFleet(
  placements: readonly ShipPlacement[],
  lengths: readonly number[],
  boardSize: number,
): FleetCheck {
  if (placements.length !== lengths.length) return { ok: false, problem: 'COUNT', ship: null };
  const placed: PlacedShip[] = [];
  for (const [ship, placement] of placements.entries()) {
    const length = lengths[ship] as number;
    const problem = checkPlacement(placed, placement, length, boardSize);
    if (problem !== null) return { ok: false, problem, ship };
    placed.push({ placement, length });
  }
  return { ok: true };
}

export function keyOf(cell: Cell): string {
  return `${cell.row},${cell.col}`;
}
