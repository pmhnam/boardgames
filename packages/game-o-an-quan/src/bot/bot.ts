import type { BotDecisionInput, BotStrategy, SeededRandom } from '@bgp/game-core';
import type { OAnQuanAction } from '../domain/actions.js';
import { otherSeat } from '../domain/board.js';
import type { OAnQuanPosition } from '../domain/state.js';
import { advance, getLegalMoves, type LegalMove } from '../rules/move.rules.js';
import { seatOf, toPosition } from '../rules/turn.rules.js';
import { scoreOf } from '../scoring/score.js';
import type { OAnQuanView } from '../visibility/public-view.js';

const WIN = 1_000_000;
const HARD_DEPTH = 4;

/** How far ahead `seat` is; a finished match counts as won or lost outright. */
function lead(position: OAnQuanPosition, seat: number): number {
  const difference =
    scoreOf(position.quanValue, position, seat) -
    scoreOf(position.quanValue, position, otherSeat(seat));
  if (position.endReason === null) return difference;
  return difference + Math.sign(difference) * WIN;
}

/** Negamax with alpha-beta: the value of `position` for whoever is to move in it. */
function search(position: OAnQuanPosition, depth: number, alpha: number, beta: number): number {
  if (position.endReason !== null || depth === 0) return lead(position, position.activeSeat);
  let best = -Infinity;
  let floor = alpha;
  for (const move of getLegalMoves(position.cellsPerSide, position, position.activeSeat)) {
    const next = advance(position, move.pit, move.direction).position;
    // A finished position keeps the mover as its active seat; otherwise the turn has passed.
    const value =
      next.endReason !== null
        ? lead(next, position.activeSeat)
        : -search(next, depth - 1, -beta, -floor);
    if (value > best) best = value;
    if (best > floor) floor = best;
    if (floor >= beta) break;
  }
  return best;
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

/**
 * - easy: any legal move;
 * - normal: the move that leaves it furthest ahead straight away;
 * - hard: looks a few turns ahead, assuming the opponent answers as well as it can.
 *
 * All three play from the seat's own view, with the same rules the engine uses.
 */
export const OAnQuanBot: BotStrategy<OAnQuanView, OAnQuanAction> = {
  chooseAction({ view, playerId, level, random }: BotDecisionInput<OAnQuanView>) {
    const seat = seatOf(view, playerId);
    const moves = view.legalMoves;
    if (moves.length === 0) throw new Error('Ô Ăn Quan bot asked to move with no move');

    let move: LegalMove;
    if (level === 'easy') {
      move = random.pick(moves);
    } else {
      const position = toPosition(view);
      const depth = level === 'hard' ? HARD_DEPTH : 1;
      move = pickBest(
        moves,
        (option) => {
          const next = advance(position, option.pit, option.direction).position;
          return next.endReason !== null || depth === 1
            ? lead(next, seat)
            : -search(next, depth - 1, -Infinity, Infinity);
        },
        random,
      );
    }
    return { type: 'SOW', pit: move.pit, direction: move.direction };
  },
};
