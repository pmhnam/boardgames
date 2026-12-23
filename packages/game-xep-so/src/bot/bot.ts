import type { BotStrategy } from '@bgp/game-core';
import type { XepSoAction } from '../domain/actions.js';
import type { Tile } from '../domain/tiles.js';
import { readSet } from '../rules/set.rules.js';
import type { XepSoView } from '../visibility/public-view.js';
import { solve, type Solution } from './solver.js';

/** How often an easy bot misses that it could play, so a beginner can win. */
const EASY_MISS_CHANCE = 0.25;

/** A wild is kept back unless spending it gets at least two more tiles down. */
const TILE_WORTH = 1000;
const WILD_WORTH = -1500;

/** Every tile counts the same, and among equals the high ones go first. */
function byTiles(tile: Tile, value: number): number {
  return tile.value === null ? WILD_WORTH : TILE_WORTH + value;
}

const ids = (sets: readonly (readonly Tile[])[]) => sets.map((set) => set.map((tile) => tile.id));

/**
 * Plays from its own view. Easy lays only sets it holds whole, and at times misses those; normal
 * also adds single tiles to the sets on the table; hard rearranges the whole table to get the
 * most tiles down, disturbing no more of it than that takes.
 */
export const XepSoBot: BotStrategy<XepSoView, XepSoAction> = {
  chooseAction({ view, level, random }) {
    const rest: XepSoAction = view.legal.draw ? { type: 'DRAW' } : { type: 'PASS' };
    const me = view.me;
    if (!me || !view.legal.play) return rest;
    // Only while drawing is still possible: a bot that passed by mistake could end the game.
    if (level === 'easy' && view.legal.draw && random.next() < EASY_MISS_CHANCE) return rest;

    const table = view.table.map((set) => set.tiles);
    if (!me.opened) {
      const opening = open(me.rack, view);
      return opening ? { type: 'PLAY', table: ids([...table, ...opening]) } : rest;
    }

    const plan =
      level === 'hard'
        ? rearrange(table, me.rack, view.maxValue)
        : layWhole(table, me.rack, view.maxValue, level === 'normal');
    return plan.used > 0 ? { type: 'PLAY', table: ids(plan.table) } : rest;
  },
};

/** The dearest sets on the rack, if they are worth enough to open with. */
function open(rack: readonly Tile[], view: XepSoView): Tile[][] | null {
  const { maxValue, openingPoints } = view;
  const attempt = (worth: (tile: Tile, value: number) => number) => {
    const found = solve({ required: [], optional: rack, maxValue, worth });
    if (!found || found.used.length === 0) return null;
    const points = found.sets.reduce((sum, set) => sum + (readSet(set, maxValue)?.points ?? 0), 0);
    return points >= openingPoints ? found.sets : null;
  };
  // Without spending a wild if it can be helped.
  return attempt(byTiles) ?? attempt((_, value) => value);
}

interface Plan {
  table: Tile[][];
  /** Tiles laid from the rack. */
  used: number;
}

/** Leaves the table's sets whole: new sets from the rack, then, if asked, single tiles added on. */
function layWhole(
  table: readonly Tile[][],
  rack: readonly Tile[],
  maxValue: number,
  addOn: boolean,
): Plan {
  const own = solve({ required: [], optional: rack, maxValue, worth: byTiles });
  const laid = new Set(own?.used.map((tile) => tile.id));
  const after = [...table, ...(own?.sets ?? [])];
  if (addOn) {
    // Adding one tile can make room for the next, so go round until none fits.
    for (let added = true; added;) {
      added = false;
      for (const tile of rack) {
        if (laid.has(tile.id) || tile.value === null) continue;
        const at = after.findIndex((set) => readSet([...set, tile], maxValue) !== null);
        if (at < 0) continue;
        after[at] = [...after[at]!, tile];
        laid.add(tile.id);
        added = true;
      }
    }
  }
  return { table: after, used: laid.size };
}

/** The most tiles that can go down, whatever it takes. */
function rearrange(table: readonly Tile[][], rack: readonly Tile[], maxValue: number): Plan {
  const search = (loose: readonly Tile[][], worth: typeof byTiles): Solution | null =>
    solve({ required: loose.flat(), optional: rack, maxValue, worth });

  // Going out beats everything, wilds and all.
  const everything = search(table, (_, value) => TILE_WORTH + value);
  const goesOut = everything?.used.length === rack.length;
  const worth = goesOut ? (_: Tile, value: number) => TILE_WORTH + value : byTiles;
  let best = goesOut ? everything : search(table, byTiles);
  if (!best || best.used.length === 0) return { table: [...table], used: 0 };

  // Put back, one by one, every set the plan can do without touching.
  let loose = [...table];
  const kept: Tile[][] = [];
  for (const set of table) {
    const others = loose.filter((other) => other !== set);
    const without = search(others, worth);
    if (without && without.worth >= best.worth) {
      best = without;
      loose = others;
      kept.push(set);
    }
  }
  return { table: [...kept, ...best.sets], used: best.used.length };
}
