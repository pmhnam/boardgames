import type { BotDecisionInput, BotStrategy, SeededRandom } from '@bgp/game-core';
import type { PlaceStoneAction } from '../domain/actions.js';
import { DIRECTIONS, toPosition, type Position } from '../domain/board.js';
import { getOpponentId } from '../rules/turn.rules.js';
import { isWinningRun, runThrough } from '../rules/win.rules.js';
import type { CaroView } from '../visibility/public-view.js';

const WIN = 10_000_000;

/** Legal cells within `radius` of a stone; the centre on an empty board. */
function candidates(view: CaroView, radius: number): Position[] {
  const near = new Set<number>();
  view.cells.forEach((cell, index) => {
    if (cell === null) return;
    const { row, col } = toPosition(view.size, index);
    for (let dr = -radius; dr <= radius; dr += 1) {
      for (let dc = -radius; dc <= radius; dc += 1) {
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < view.size && c >= 0 && c < view.size) near.add(r * view.size + c);
      }
    }
  });
  const legal = view.legalPositions;
  const close = legal.filter((position) => near.has(position.row * view.size + position.col));
  if (close.length > 0) return close;
  const centre = Math.floor(view.size / 2);
  return legal.filter((position) => position.row === centre && position.col === centre).length > 0
    ? [{ row: centre, col: centre }]
    : legal;
}

function pickBest<T>(options: readonly T[], value: (option: T) => number, random: SeededRandom): T {
  let best: T[] = [];
  let bestValue = -Infinity;
  for (const option of options) {
    const optionValue = value(option);
    if (optionValue > bestValue) {
      best = [option];
      bestValue = optionValue;
    } else if (optionValue === bestValue) {
      best.push(option);
    }
  }
  return random.pick(best);
}

function wins(view: CaroView, position: Position, playerId: string): boolean {
  return DIRECTIONS.some((direction) =>
    isWinningRun(
      runThrough(view, position, direction, playerId),
      view.winLength,
      view.blockedEndsRule,
    ),
  );
}

/** Longest-run value for `playerId` playing at `position`, ignoring whether ends are open. */
function lengthValue(view: CaroView, position: Position, playerId: string): number {
  return DIRECTIONS.reduce((total, direction) => {
    const length = runThrough(view, position, direction, playerId).stones.length;
    return total + length * length;
  }, 0);
}

/** How threatening a stone of `playerId` at `position` is, counting open ends. */
function threatValue(view: CaroView, position: Position, playerId: string): number {
  let total = 0;
  for (const direction of DIRECTIONS) {
    const run = runThrough(view, position, direction, playerId);
    if (isWinningRun(run, view.winLength, view.blockedEndsRule)) return WIN;
    const open = run.ends.filter((end) => end === 'empty').length;
    const missing = view.winLength - run.stones.length;
    if (open === 0 || missing <= 0) continue;
    if (missing === 1) total += open === 2 ? 50_000 : 5_000;
    else if (missing === 2) total += open === 2 ? 3_000 : 300;
    else if (missing === 3) total += open === 2 ? 100 : 20;
    else total += open * 2;
  }
  return total;
}

/**
 * - easy: any empty cell next to a stone;
 * - normal: wins if it can, blocks a win if it must, otherwise lengthens its longest line;
 * - hard: weighs the threats it makes against the ones it takes from the opponent, counting
 *   open ends and the blocked-ends rule.
 */
/** Places a stone every turn; it never resigns. */
export const CaroBot: BotStrategy<CaroView, PlaceStoneAction> = {
  chooseAction({ view, playerId, level, random }: BotDecisionInput<CaroView>) {
    if (view.legalPositions.length === 0) throw new Error('Caro bot asked to move with no move');
    const opponentId = getOpponentId(view, playerId);

    let position: Position;
    if (level === 'easy') {
      position = random.pick(candidates(view, 1));
    } else if (level === 'normal') {
      const options = candidates(view, 1);
      const winning = options.filter((option) => wins(view, option, playerId));
      const blocking = options.filter((option) => wins(view, option, opponentId));
      position =
        winning.length > 0
          ? random.pick(winning)
          : blocking.length > 0
            ? random.pick(blocking)
            : pickBest(options, (option) => lengthValue(view, option, playerId), random);
    } else {
      position = pickBest(
        candidates(view, 2),
        (option) =>
          threatValue(view, option, playerId) + 0.9 * threatValue(view, option, opponentId),
        random,
      );
    }
    return { type: 'PLACE_STONE', position };
  },
};
