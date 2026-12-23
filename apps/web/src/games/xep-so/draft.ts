import { XEP_SO_SUITS, readXepSoSet, type XepSoTile, type XepSoView } from '@bgp/game-xep-so';

/**
 * The turn being put together: the player moves tiles about here, and only the table they end
 * up with is sent. The server judges it; what is read here is just to show how it stands.
 */
export interface DraftSet {
  /** Stays the same while the set does, so React keeps its tiles in place. */
  key: string;
  tiles: XepSoTile[];
  /** On the table when the turn began, rather than made this turn. */
  old: boolean;
}

export interface Draft {
  sets: DraftSet[];
  rack: XepSoTile[];
  /** Tiles that began the turn on the rack: these alone may go back to it. */
  ownIds: ReadonlySet<string>;
  /** Before opening, the sets already on the table are off limits. */
  opened: boolean;
  nextKey: number;
}

/** Where tiles are moved to: a set by its key, a new set, or back to the rack. */
export type Target = { set: string } | 'new' | 'rack';

export type RackOrder = 'suit' | 'value';

export function startDraft(view: XepSoView): Draft {
  const rack = view.me?.rack ?? [];
  return {
    sets: view.table.map((set, index) => ({ key: `t${index}`, tiles: set.tiles, old: true })),
    rack,
    ownIds: new Set(rack.map((tile) => tile.id)),
    opened: view.me?.opened ?? false,
    nextKey: 0,
  };
}

export function sortRack(rack: readonly XepSoTile[], order: RackOrder): XepSoTile[] {
  // Wilds last, whichever way.
  const suit = (tile: XepSoTile) =>
    tile.suit === null ? XEP_SO_SUITS.length : XEP_SO_SUITS.indexOf(tile.suit);
  const value = (tile: XepSoTile) => tile.value ?? Infinity;
  const compare = (a: number, b: number) => (a === b ? 0 : a - b);
  return [...rack].sort((a, b) =>
    order === 'suit'
      ? compare(suit(a), suit(b)) || compare(value(a), value(b))
      : compare(value(a), value(b)) || compare(suit(a), suit(b)),
  );
}

/** Whether the player may touch this set at all. */
export function isOpenSet(draft: Draft, set: DraftSet): boolean {
  return draft.opened || !set.old;
}

export function canMoveTo(draft: Draft, ids: ReadonlySet<string>, target: Target): boolean {
  if (ids.size === 0) return false;
  if (target === 'new') return true;
  if (target === 'rack') {
    return (
      [...ids].every((id) => draft.ownIds.has(id)) && laidTiles(draft).some((t) => ids.has(t.id))
    );
  }
  const set = draft.sets.find((candidate) => candidate.key === target.set);
  return (
    set !== undefined &&
    isOpenSet(draft, set) &&
    [...ids].some((id) => !set.tiles.some((t) => t.id === id))
  );
}

/** Moves tiles, wherever they are, and tidies the sets they left and joined. */
export function moveTiles(
  draft: Draft,
  ids: ReadonlySet<string>,
  target: Target,
  maxValue: number,
): Draft {
  if (!canMoveTo(draft, ids, target)) return draft;
  const everywhere = [...draft.rack, ...draft.sets.flatMap((set) => set.tiles)];
  const moving = everywhere.filter((tile) => ids.has(tile.id));
  let nextKey = draft.nextKey;

  const sets: DraftSet[] = [];
  const put = (set: DraftSet, tiles: XepSoTile[]) => {
    if (tiles.length === set.tiles.length && tiles.every((tile, at) => tile === set.tiles[at])) {
      sets.push(set);
      return;
    }
    tidy(tiles, maxValue).forEach((part, index) => {
      sets.push(
        index === 0 ? { ...set, tiles: part } : { key: `n${nextKey++}`, tiles: part, old: set.old },
      );
    });
  };
  for (const set of draft.sets) {
    const joins = typeof target === 'object' && target.set === set.key;
    const left = set.tiles.filter((tile) => !ids.has(tile.id));
    put(set, joins ? [...left, ...moving] : left);
  }
  if (target === 'new') {
    for (const part of tidy(moving, maxValue)) {
      sets.push({ key: `n${nextKey++}`, tiles: part, old: false });
    }
  }

  const rack = draft.rack.filter((tile) => !ids.has(tile.id));
  return { ...draft, sets, rack: target === 'rack' ? [...rack, ...moving] : rack, nextKey };
}

/**
 * How tiles lie once moved: in reading order if they make a set; as two sets if a run was broken
 * in the middle, or was given a second copy of one of its numbers; else as they are, to be
 * finished. Nothing is left of a set that lost its last tile.
 */
function tidy(tiles: XepSoTile[], maxValue: number): XepSoTile[][] {
  if (tiles.length === 0) return [];
  const whole = readXepSoSet(tiles, maxValue);
  if (whole) return [whole.tiles];

  const numbered = tiles.every((tile) => tile.value !== null);
  const oneSuit = new Set(tiles.map((tile) => tile.suit)).size === 1;
  const ordered = numbered && oneSuit ? sortRack(tiles, 'value') : tiles;
  for (let cut = 3; cut <= ordered.length - 3; cut++) {
    const low = readXepSoSet(ordered.slice(0, cut), maxValue);
    const high = readXepSoSet(ordered.slice(cut), maxValue);
    if (low?.kind === 'RUN' && high?.kind === 'RUN') return [low.tiles, high.tiles];
  }
  return [ordered];
}

/** The player's own tiles that are on the table now. */
export function laidTiles(draft: Draft): XepSoTile[] {
  return draft.sets.flatMap((set) => set.tiles).filter((tile) => draft.ownIds.has(tile.id));
}

export interface DraftStanding {
  laid: number;
  /** Sets that are neither a run nor a group yet. */
  brokenKeys: ReadonlySet<string>;
  /** What the new sets add up to, for a player still to open. */
  openingPoints: number;
}

export function standing(draft: Draft, maxValue: number): DraftStanding {
  const brokenKeys = new Set<string>();
  let openingPoints = 0;
  for (const set of draft.sets) {
    const reading = readXepSoSet(set.tiles, maxValue);
    if (!reading) brokenKeys.add(set.key);
    else if (!set.old) openingPoints += reading.points;
  }
  return { laid: laidTiles(draft).length, brokenKeys, openingPoints };
}

/** The number each wild of a set stands for, by tile id. Empty for a set not finished yet. */
export function wildValues(tiles: readonly XepSoTile[], maxValue: number): Map<string, number> {
  const values = new Map<string, number>();
  const reading = readXepSoSet(tiles, maxValue);
  const at = reading?.tiles.findIndex((tile) => tile.value !== null) ?? -1;
  const known = reading?.tiles[at]?.value;
  if (!reading || known == null) return values;
  reading.tiles.forEach((tile, index) => {
    if (tile.value !== null) return;
    values.set(tile.id, reading.kind === 'RUN' ? known + index - at : known);
  });
  return values;
}

export function tableToSend(draft: Draft): string[][] {
  return draft.sets.map((set) => set.tiles.map((tile) => tile.id));
}
