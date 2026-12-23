/** In the order a rack is sorted. A group holds each suit at most once, so there are four. */
export const SUITS = ['sun', 'leaf', 'wave', 'plum'] as const;

export type Suit = (typeof SUITS)[number];

export interface NumberTile {
  id: string;
  suit: Suit;
  value: number;
}

/** A star: stands for whatever tile its set needs. */
export interface WildTile {
  id: string;
  suit: null;
  value: null;
}

export type Tile = NumberTile | WildTile;

export interface TileCounts {
  /** Each suit runs from 1 to this. */
  maxValue: number;
  /** How many of every number tile there are. */
  copies: number;
  wilds: number;
}

/** Every tile of the game, in a fixed order. Ids say what the tile is: `sun-7-1`, `wild-2`. */
export function allTiles(counts: TileCounts): Tile[] {
  const tiles: Tile[] = [];
  for (const suit of SUITS) {
    for (let value = 1; value <= counts.maxValue; value++) {
      for (let copy = 1; copy <= counts.copies; copy++) {
        tiles.push({ id: `${suit}-${value}-${copy}`, suit, value });
      }
    }
  }
  for (let copy = 1; copy <= counts.wilds; copy++) {
    tiles.push({ id: `wild-${copy}`, suit: null, value: null });
  }
  return tiles;
}

/** The tile an id names. Only for ids already known to be in play. */
export function tileOf(id: string): Tile {
  const [suit, value] = id.split('-');
  if (suit === 'wild') return { id, suit: null, value: null };
  return { id, suit: suit as Suit, value: Number(value) };
}
