import type { BotDecisionInput, BotStrategy, SeededRandom } from '@bgp/game-core';
import type { BanTauAction } from '../domain/actions.js';
import type { Cell } from '../domain/state.js';
import { randomFleet } from '../random/random-fleet.js';
import { keyOf, shipCells } from '../rules/fleet.rules.js';
import { otherSeat, seatOf } from '../rules/turn.rules.js';
import type { BanTauView, WatersView } from '../visibility/public-view.js';

type Mark = 'UNKNOWN' | 'MISS' | 'HIT' | 'SUNK';

/** What the bot knows of the enemy waters, from its own view alone. */
interface Chart {
  size: number;
  marks: Map<string, Mark>;
  /** Hits not yet part of a sunk ship. */
  openHits: Cell[];
  /** Lengths of the enemy ships still afloat. */
  afloat: number[];
}

const DIRECTIONS: readonly Cell[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

function chartOf(view: BanTauView, waters: WatersView): Chart {
  const marks = new Map<string, Mark>();
  for (const shot of waters.shots) marks.set(keyOf(shot), shot.hit ? 'HIT' : 'MISS');
  for (const ship of waters.ships) {
    if (!ship.sunk) continue;
    for (const cell of shipCells(ship, ship.length)) marks.set(keyOf(cell), 'SUNK');
  }
  const openHits = waters.shots.filter((shot) => marks.get(keyOf(shot)) === 'HIT');
  const afloat = view.fleet.filter((_, ship) => !waters.sunk[ship]);
  return { size: view.boardSize, marks, openHits, afloat };
}

function markAt(chart: Chart, cell: Cell): Mark | null {
  if (cell.row < 0 || cell.col < 0 || cell.row >= chart.size || cell.col >= chart.size) return null;
  return chart.marks.get(keyOf(cell)) ?? 'UNKNOWN';
}

function unknownCells(chart: Chart): Cell[] {
  const cells: Cell[] = [];
  for (let row = 0; row < chart.size; row++) {
    for (let col = 0; col < chart.size; col++) {
      if (markAt(chart, { row, col }) === 'UNKNOWN') cells.push({ row, col });
    }
  }
  return cells;
}

function step(cell: Cell, direction: Cell, times = 1): Cell {
  return { row: cell.row + direction.row * times, col: cell.col + direction.col * times };
}

/** Squares next to an open hit; those that carry on a line of two hits come first. */
function targetCells(chart: Chart): Cell[] {
  const inLine: Cell[] = [];
  const beside: Cell[] = [];
  for (const hit of chart.openHits) {
    for (const direction of DIRECTIONS) {
      const next = step(hit, direction);
      if (markAt(chart, next) !== 'UNKNOWN') continue;
      if (markAt(chart, step(hit, direction, -1)) === 'HIT') inLine.push(next);
      else beside.push(next);
    }
  }
  return inLine.length > 0 ? inLine : beside;
}

/** Hunt and target: finish off a wounded ship, otherwise search a checkerboard. */
function normalShot(chart: Chart, random: SeededRandom): Cell {
  const targets = targetCells(chart);
  if (targets.length > 0) return random.pick(targets);
  const unknown = unknownCells(chart);
  const smallest = Math.min(...chart.afloat);
  const checkerboard = unknown.filter(
    (cell) => (cell.row + cell.col) % Math.max(smallest, 2) === 0,
  );
  return random.pick(checkerboard.length > 0 ? checkerboard : unknown);
}

/**
 * How many ways the ships still afloat could lie over each unknown square, given every miss and
 * sunk ship. With an open hit, only the ways that run through one count, weighted by how many.
 */
function densityShot(chart: Chart, random: SeededRandom): Cell {
  const unknown = unknownCells(chart);
  const tally = (needHits: boolean) => {
    const weight = new Map<string, number>();
    for (const length of chart.afloat) {
      for (let row = 0; row < chart.size; row++) {
        for (let col = 0; col < chart.size; col++) {
          for (const orientation of ['H', 'V'] as const) {
            const cells = shipCells({ row, col, orientation }, length);
            const marks = cells.map((cell) => markAt(chart, cell));
            if (marks.some((mark) => mark === null || mark === 'MISS' || mark === 'SUNK')) continue;
            const hits = marks.filter((mark) => mark === 'HIT').length;
            if (needHits && hits === 0) continue;
            const value = needHits ? hits * hits : 1;
            for (const [index, cell] of cells.entries()) {
              if (marks[index] !== 'UNKNOWN') continue;
              weight.set(keyOf(cell), (weight.get(keyOf(cell)) ?? 0) + value);
            }
          }
        }
      }
    }
    return weight;
  };

  let weight = chart.openHits.length > 0 ? tally(true) : new Map<string, number>();
  if (weight.size === 0) weight = tally(false);
  if (weight.size === 0) return random.pick(unknown);

  let best: Cell[] = [];
  let bestWeight = 0;
  for (const cell of unknown) {
    const value = weight.get(keyOf(cell)) ?? 0;
    if (value > bestWeight) {
      best = [cell];
      bestWeight = value;
    } else if (value === bestWeight && value > 0) {
      best.push(cell);
    }
  }
  return random.pick(best.length > 0 ? best : unknown);
}

/**
 * - easy: any square it has not fired at;
 * - normal: finishes a ship it has hit, otherwise searches a checkerboard;
 * - hard: fires where the ships still afloat are most likely to be.
 *
 * Every level hides its own fleet at random.
 */
export const BanTauBot: BotStrategy<BanTauView, BanTauAction> = {
  chooseAction({ view, playerId, level, random }: BotDecisionInput<BanTauView>) {
    if (view.legal.canPlace) {
      return { type: 'PLACE_FLEET', ships: randomFleet(view.fleet, view.boardSize, random) };
    }
    if (!view.legal.canFire) throw new Error('Bắn Tàu bot asked to act with nothing to do');

    const enemy = view.waters[otherSeat(seatOf(view, playerId))];
    if (!enemy) throw new Error('Bắn Tàu bot has no enemy waters');
    const chart = chartOf(view, enemy);
    const target =
      level === 'easy'
        ? random.pick(unknownCells(chart))
        : level === 'normal'
          ? normalShot(chart, random)
          : densityShot(chart, random);
    return { type: 'FIRE', row: target.row, col: target.col };
  },
};
