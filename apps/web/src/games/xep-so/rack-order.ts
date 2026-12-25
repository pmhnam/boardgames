import { XEP_SO_SUITS, type XepSoTile } from '@bgp/game-xep-so';
import type { Draft } from './draft';

/** How the player's rack is laid out: sorted, or by hand, as the tile ids in their order. */
export type RackOrder = 'suit' | 'value' | readonly string[];

export function sortRack(rack: readonly XepSoTile[], order: RackOrder): XepSoTile[] {
  const compare = (a: number, b: number) => (a === b ? 0 : a - b);
  if (typeof order !== 'string') {
    // A tile drawn since goes last, where it is easy to see.
    const places = new Map(order.map((id, at) => [id, at]));
    const place = (tile: XepSoTile) => places.get(tile.id) ?? Infinity;
    return [...rack].sort((a, b) => compare(place(a), place(b)));
  }
  // Wilds last, whichever way.
  const suit = (tile: XepSoTile) =>
    tile.suit === null ? XEP_SO_SUITS.length : XEP_SO_SUITS.indexOf(tile.suit);
  const value = (tile: XepSoTile) => tile.value ?? Infinity;
  return [...rack].sort((a, b) =>
    order === 'suit'
      ? compare(suit(a), suit(b)) || compare(value(a), value(b))
      : compare(value(a), value(b)) || compare(suit(a), suit(b)),
  );
}

/**
 * The order once some of the player's own tiles are put down together around a place on the
 * rack, counted from its first tile. Tiles laid on the table keep a place too, so they come
 * back to it. An order that would look no different stays as it was, sorted or not.
 */
export function arrangeRack(
  draft: Draft,
  order: RackOrder,
  ids: ReadonlySet<string>,
  place: number,
): RackOrder {
  const onTable = draft.sets.flatMap((set) => set.tiles).filter((t) => draft.ownIds.has(t.id));
  const own = sortRack([...draft.rack, ...onTable], order).map((tile) => tile.id);
  const moving = own.filter((id) => ids.has(id));
  const staying = own.filter((id) => !ids.has(id));

  const onRack = new Set(draft.rack.map((tile) => tile.id));
  const inView = staying.filter((id) => onRack.has(id));
  const first = Math.max(0, place - Math.floor((moving.length - 1) / 2));
  const next = inView[first];
  const cut = next === undefined ? staying.length : staying.indexOf(next);

  const arranged = [...staying.slice(0, cut), ...moving, ...staying.slice(cut)];
  return arranged.every((id, at) => id === own[at]) ? order : arranged;
}

/**
 * The place on the rack nearest a point, counted along the tiers. `columns` and `tiers` are where
 * the middles of its tiles are, across and down.
 */
export function placeAt(
  columns: readonly number[],
  tiers: readonly number[],
  x: number,
  y: number,
): number {
  const nearest = (middles: readonly number[], at: number) =>
    middles.reduce(
      (best, middle, index) =>
        Math.abs(middle - at) < Math.abs((middles[best] as number) - at) ? index : best,
      0,
    );
  return nearest(tiers, y) * columns.length + nearest(columns, x);
}

/** The order kept for this match, if what is stored is one. Anything else means sorted by suit. */
export function parseRackOrder(stored: string | null, matchId: string): RackOrder {
  try {
    const kept = JSON.parse(stored ?? 'null') as { matchId?: unknown; order?: unknown } | null;
    if (kept?.matchId !== matchId) return 'suit';
    const { order } = kept;
    if (order === 'value') return order;
    if (Array.isArray(order) && order.every((id) => typeof id === 'string')) return order;
  } catch {
    // Not something this page wrote.
  }
  return 'suit';
}
