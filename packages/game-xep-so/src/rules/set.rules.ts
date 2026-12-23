import { SUITS, type NumberTile, type Tile } from '../domain/tiles.js';

export const MIN_SET_SIZE = 3;

/** A valid set, in reading order, and what it is worth with its wilds standing in. */
export interface SetReading<T extends Tile = Tile> {
  kind: 'RUN' | 'GROUP';
  tiles: T[];
  points: number;
}

function isNumber<T extends Tile>(tile: T): tile is T & NumberTile {
  return tile.value !== null;
}

/** Three or four tiles of one number, no suit twice. */
function readGroup<T extends Tile>(tiles: readonly T[]): SetReading<T> | null {
  if (tiles.length < MIN_SET_SIZE || tiles.length > SUITS.length) return null;
  const numbers = tiles.filter(isNumber);
  const value = numbers[0]?.value;
  if (value === undefined || numbers.some((tile) => tile.value !== value)) return null;
  if (new Set(numbers.map((tile) => tile.suit)).size !== numbers.length) return null;
  return { kind: 'GROUP', tiles: [...tiles], points: value * tiles.length };
}

function runPoints(first: number, length: number): number {
  return (length * (2 * first + length - 1)) / 2;
}

/** The value a run starts from if `tiles` already read as one from left to right. */
function runStart(tiles: readonly Tile[], maxValue: number): number | null {
  const at = tiles.findIndex(isNumber);
  if (at < 0) return null;
  const first = (tiles[at] as NumberTile).value - at;
  if (first < 1 || first + tiles.length - 1 > maxValue) return null;
  return tiles.every((tile, index) => !isNumber(tile) || tile.value === first + index)
    ? first
    : null;
}

/**
 * Three or more numbers of one suit in a row. Tiles laid out in order are kept as they are,
 * wilds included; otherwise the numbers are sorted, wilds fill the gaps, and any left over go
 * on the high end, then the low.
 */
function readRun<T extends Tile>(tiles: readonly T[], maxValue: number): SetReading<T> | null {
  if (tiles.length < MIN_SET_SIZE || tiles.length > maxValue) return null;
  const numbers = tiles.filter(isNumber).sort((a, b) => a.value - b.value);
  const lowest = numbers[0];
  if (!lowest || numbers.some((tile) => tile.suit !== lowest.suit)) return null;

  const start = runStart(tiles, maxValue);
  if (start !== null) {
    return { kind: 'RUN', tiles: [...tiles], points: runPoints(start, tiles.length) };
  }

  const wilds: T[] = tiles.filter((tile) => !isNumber(tile));
  const ordered: T[] = [];
  let next = lowest.value;
  for (const tile of numbers) {
    if (tile.value < next) return null; // The same number twice.
    while (next < tile.value) {
      const wild = wilds.shift();
      if (!wild) return null;
      ordered.push(wild);
      next += 1;
    }
    ordered.push(tile);
    next += 1;
  }
  let first = lowest.value;
  for (const wild of wilds) {
    if (next <= maxValue) {
      ordered.push(wild);
      next += 1;
    } else {
      // Always room: the set is no longer than the suit.
      ordered.unshift(wild);
      first -= 1;
    }
  }
  return { kind: 'RUN', tiles: ordered, points: runPoints(first, ordered.length) };
}

/**
 * Reads tiles, in any order, as a set; null if they are not one. Wilds can make some tiles both
 * a run and a group (a 7 and two wilds): the reading worth more is taken.
 */
export function readSet<T extends Tile>(
  tiles: readonly T[],
  maxValue: number,
): SetReading<T> | null {
  const group = readGroup(tiles);
  const run = readRun(tiles, maxValue);
  if (group && run) return run.points >= group.points ? run : group;
  return group ?? run;
}
