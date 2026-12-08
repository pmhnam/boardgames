import type { LastShot, Orientation, ShipPlacement, ShipView, WatersView } from '@bgp/game-ban-tau';

/**
 * Where things sit on a sea, for drawing it and for dragging ships round it. None of this says
 * whether a ship may go somewhere: `checkPlacement` from the engine does, and the server decides.
 */

export interface Square {
  row: number;
  col: number;
}

/** A square read back from a cell's `data-row` and `data-col`, or null for anything else. */
export function squareOf(row: string | undefined, col: string | undefined): Square | null {
  if (row === undefined || col === undefined || row === '' || col === '') return null;
  const r = Number(row);
  const c = Number(col);
  return Number.isInteger(r) && Number.isInteger(c) ? { row: r, col: c } : null;
}

/** How far along a ship (0 at the bow) the square `at` is, or null when the ship is not on it. */
export function grabOffset(placement: ShipPlacement, length: number, at: Square): number | null {
  const offset = placement.orientation === 'H' ? at.col - placement.col : at.row - placement.row;
  const across =
    placement.orientation === 'H' ? at.row === placement.row : at.col === placement.col;
  return across && offset >= 0 && offset < length ? offset : null;
}

/** Where the bow goes when a ship held `grab` squares from its bow is over `pointer`. */
export function bowFromGrab(pointer: Square, grab: number, orientation: Orientation): Square {
  return orientation === 'H'
    ? { row: pointer.row, col: pointer.col - grab }
    : { row: pointer.row - grab, col: pointer.col };
}

/** The ship turned the other way about its bow. */
export function turned(placement: ShipPlacement): ShipPlacement {
  return { ...placement, orientation: placement.orientation === 'H' ? 'V' : 'H' };
}

/** The ship in `waters` the last shot sank, when it sank one there. */
export function justSunkShip(waters: WatersView, lastShot: LastShot | null): ShipView | null {
  if (lastShot?.result !== 'SUNK') return null;
  return (
    waters.ships.find((ship) => ship.sunk && grabOffset(ship, ship.length, lastShot) !== null) ??
    null
  );
}

/** Every shot fired in the match so far, so a new shot can restart its animation. */
export function shotsFired(waters: readonly WatersView[]): number {
  return waters.reduce((total, sea) => total + sea.shots.length, 0);
}

export interface ShotStats {
  shots: number;
  hits: number;
  /** Hits as a whole percentage of shots; 0 before the first shot. */
  accuracy: number;
  /** Ships of these waters that are sunk. */
  sunk: number;
}

/** How the shooting into one seat's waters went. */
export function shotStats(waters: WatersView): ShotStats {
  const shots = waters.shots.length;
  const hits = waters.shots.filter((shot) => shot.hit).length;
  return {
    shots,
    hits,
    accuracy: shots === 0 ? 0 : Math.round((hits / shots) * 100),
    sunk: waters.sunk.filter(Boolean).length,
  };
}
