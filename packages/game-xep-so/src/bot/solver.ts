import { SUITS, type NumberTile, type Tile } from '../domain/tiles.js';
import { MIN_SET_SIZE } from '../rules/set.rules.js';

/**
 * Finds the best way to lay tiles out as runs and groups when some of them must be used (what
 * is on the table) and others may be (the rack).
 *
 * It walks the values from 1 up. All that the choices so far mean for the values still to come
 * is how long the runs still open in each suit are, and how many wilds are spent, so for each
 * such situation only the best way to reach it is kept. A length of three stands for three or
 * more: such a run may stop anywhere. With at most two of any tile, a suit has at most two runs
 * open at once.
 */
export interface SolveInput {
  /** Every one of these ends up in a set. */
  required: readonly Tile[];
  /** These are used where it pays. */
  optional: readonly Tile[];
  maxValue: number;
  /** What laying an optional tile is worth. A wild counts as the value it stands for. */
  worth(tile: Tile, value: number): number;
}

export interface Solution {
  sets: Tile[][];
  /** The optional tiles laid. */
  used: Tile[];
  worth: number;
}

/** The lengths of a suit's two open runs, shorter first, numbered 0 to 9. */
const LENGTHS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 1],
  [1, 2],
  [1, 3],
  [2, 2],
  [2, 3],
  [3, 3],
];

function lengthsIndex(a: number, b: number): number {
  const [low, high] = a <= b ? [a, b] : [b, a];
  return LENGTHS.findIndex(([x, y]) => x === low && y === high);
}

/** What a suit's open runs can do at the next value: which go on, and what that leaves. */
interface RunStep {
  to: number;
  extended: number;
}

const RUN_STEPS: ReadonlyArray<readonly RunStep[]> = LENGTHS.map(([a, b]) => {
  const options = (length: number) => {
    const onward = { length: Math.min(MIN_SET_SIZE, length + 1), extended: 1 };
    // A run of one or two cannot stop yet.
    const canStop = length === 0 || length === MIN_SET_SIZE;
    return canStop ? [{ length: 0, extended: 0 }, onward] : [onward];
  };
  const steps = new Map<string, RunStep>();
  for (const first of options(a)) {
    for (const second of options(b)) {
      const step = {
        to: lengthsIndex(first.length, second.length),
        extended: first.extended + second.extended,
      };
      steps.set(`${step.to}:${step.extended}`, step);
    }
  }
  return [...steps.values()];
});

/** One suit's part in a value: how many tiles go to runs, and how many of those are wild. */
interface SuitChoice {
  from: number;
  to: number;
  extended: number;
  wildsInRuns: number;
  inGroups: number;
}

interface Situation {
  /** Total worth so far. */
  worth: number;
  previous: number;
  choice: readonly SuitChoice[];
  wildsInGroups: number;
}

/** How many groups `total` tiles make when one suit fills `most` of them; null if they cannot. */
function groupCount(total: number, most: number): number | null {
  if (total === 0) return 0;
  const count = Math.max(most, Math.ceil(total / SUITS.length));
  return count * MIN_SET_SIZE <= total ? count : null;
}

const RADIX = LENGTHS.length;
const WILDS_PLACE = RADIX ** SUITS.length;

export function solve(input: SolveInput): Solution | null {
  const { maxValue, worth } = input;
  const required = sortTiles(input.required, maxValue);
  const optional = sortTiles(input.optional, maxValue);
  const wildCount = required.wilds.length + optional.wilds.length;
  // Of equal tiles it never matters which is used: the required ones always go first.
  const wildWorth = (spent: number, value: number) => {
    const tile = optional.wilds[spent - required.wilds.length];
    return tile ? worth(tile, value) : 0;
  };

  const start: Situation = { worth: 0, previous: -1, choice: [], wildsInGroups: 0 };
  const layers: Map<number, Situation>[] = [new Map([[0, start]])];

  for (let value = 1; value <= maxValue; value++) {
    const layer = new Map<number, Situation>();
    const must = SUITS.map((_, suit) => required.numbers[suit]![value]!.length);
    const may = SUITS.map((_, suit) => optional.numbers[suit]![value]!);
    const choice: SuitChoice[] = [];

    for (const [key, situation] of layers[value - 1]!) {
      const spentBefore = Math.floor(key / WILDS_PLACE);

      const visit = (
        suit: number,
        to: number,
        spent: number,
        inGroups: number,
        most: number,
        soFar: number,
      ): void => {
        if (suit === SUITS.length) {
          for (let wilds = 0; spent + wilds <= wildCount; wilds++) {
            if (groupCount(inGroups + wilds, most) === null) continue;
            let total = soFar;
            for (let nth = spentBefore; nth < spent + wilds; nth++) total += wildWorth(nth, value);
            const nextKey = to + (spent + wilds) * WILDS_PLACE;
            const known = layer.get(nextKey);
            if (known && known.worth >= total) continue;
            layer.set(nextKey, {
              worth: total,
              previous: key,
              choice: choice.map((part) => ({ ...part })),
              wildsInGroups: wilds,
            });
          }
          return;
        }
        const from = Math.floor(key / RADIX ** suit) % RADIX;
        const extras = may[suit]!;
        for (const step of RUN_STEPS[from]!) {
          for (let wildsInRuns = 0; wildsInRuns <= step.extended; wildsInRuns++) {
            if (spent + wildsInRuns > wildCount) break;
            const numbersInRuns = step.extended - wildsInRuns;
            let gained = 0;
            for (let extra = 0; extra <= extras.length; extra++) {
              if (extra > 0) gained += worth(extras[extra - 1]!, value);
              const toGroups = must[suit]! + extra - numbersInRuns;
              if (toGroups < 0) continue;
              choice[suit] = {
                from,
                to: step.to,
                extended: step.extended,
                wildsInRuns,
                inGroups: toGroups,
              };
              visit(
                suit + 1,
                to + step.to * RADIX ** suit,
                spent + wildsInRuns,
                inGroups + toGroups,
                Math.max(most, toGroups),
                soFar + gained,
              );
            }
          }
        }
      };
      visit(0, 0, spentBefore, 0, 0, situation.worth);
    }
    layers.push(layer);
  }

  // Runs still open must be long enough to stop, and every required wild used.
  let bestKey = -1;
  let best = -Infinity;
  for (const [key, situation] of layers[maxValue]!) {
    if (Math.floor(key / WILDS_PLACE) < required.wilds.length) continue;
    const stoppable = SUITS.every((_, suit) => {
      const [a, b] = LENGTHS[Math.floor(key / RADIX ** suit) % RADIX]!;
      return (a === 0 || a === MIN_SET_SIZE) && (b === 0 || b === MIN_SET_SIZE);
    });
    if (stoppable && situation.worth > best) {
      best = situation.worth;
      bestKey = key;
    }
  }
  if (bestKey < 0) return null;

  const path: Situation[] = [];
  for (let value = maxValue, key = bestKey; value >= 1; value--) {
    const situation = layers[value]!.get(key)!;
    path.unshift(situation);
    key = situation.previous;
  }
  return layOut(path, required, optional, best);
}

interface SortedTiles {
  /** By suit, then value. */
  numbers: NumberTile[][][];
  wilds: Tile[];
}

function sortTiles(tiles: readonly Tile[], maxValue: number): SortedTiles {
  const numbers = SUITS.map(() => Array.from({ length: maxValue + 1 }, (): NumberTile[] => []));
  const wilds: Tile[] = [];
  for (const tile of tiles) {
    if (tile.value === null) wilds.push(tile);
    else numbers[SUITS.indexOf(tile.suit)]![tile.value]!.push(tile);
  }
  return { numbers, wilds };
}

/** Puts actual tiles to the choices made at each value. */
function layOut(
  path: readonly Situation[],
  required: SortedTiles,
  optional: SortedTiles,
  worth: number,
): Solution {
  const sets: Tile[][] = [];
  const laid: Tile[] = [];
  const open: Tile[][][] = SUITS.map(() => []);
  const wilds = [...required.wilds, ...optional.wilds];
  const wild = () => wilds.shift()!;

  path.forEach(({ choice, wildsInGroups }, index) => {
    const value = index + 1;
    const forGroups: Tile[][] = [];
    choice.forEach((part, suit) => {
      const numbers = [
        ...required.numbers[suit]![value]!,
        ...optional.numbers[suit]![value]!,
      ].slice(0, part.extended - part.wildsInRuns + part.inGroups) as Tile[];
      const forRuns = [
        ...Array.from({ length: part.wildsInRuns }, wild),
        ...numbers.splice(0, part.extended - part.wildsInRuns),
      ];
      open[suit] = extendRuns(open[suit]!, part, forRuns, sets);
      forGroups.push(numbers);
    });
    forGroups.push(Array.from({ length: wildsInGroups }, wild));
    sets.push(...dealGroups(forGroups));
  });

  for (const runs of open) sets.push(...runs);
  for (const set of sets) laid.push(...set);
  const rack = new Set([...optional.wilds, ...optional.numbers.flat(2)].map((tile) => tile.id));
  return { sets, used: laid.filter((tile) => rack.has(tile.id)), worth };
}

/** Carries a suit's runs over one value as `part` says, moving those that stop to `sets`. */
function extendRuns(
  runs: readonly Tile[][],
  part: SuitChoice,
  tiles: Tile[],
  sets: Tile[][],
): Tile[][] {
  // Absent runs count as empty, so there are always two.
  const both = [runs[0] ?? [], runs[1] ?? []];
  const cap = (length: number) => Math.min(MIN_SET_SIZE, length);
  for (const goOn of [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ]) {
    const after = both.map((run, nth) => (goOn[nth] ? cap(run.length + 1) : 0));
    const stopped = both.filter((run, nth) => !goOn[nth] && run.length > 0);
    const extended = goOn.filter(Boolean).length;
    if (extended !== part.extended || lengthsIndex(after[0]!, after[1]!) !== part.to) continue;
    if (stopped.some((run) => run.length < MIN_SET_SIZE)) continue;
    sets.push(...stopped);
    return both.filter((_, nth) => goOn[nth]).map((run) => [...run, tiles.shift()!]);
  }
  throw new Error('A run was carried on in a way it could not be');
}

/** Deals one value's tiles round its groups, suit by suit, so none gets a suit twice. */
function dealGroups(bySuit: readonly Tile[][]): Tile[][] {
  const tiles = bySuit.flat();
  const most = Math.max(0, ...bySuit.slice(0, SUITS.length).map((suit) => suit.length));
  const count = groupCount(tiles.length, most) ?? 0;
  const groups: Tile[][] = Array.from({ length: count }, () => []);
  tiles.forEach((tile, index) => groups[index % count]!.push(tile));
  return groups;
}
