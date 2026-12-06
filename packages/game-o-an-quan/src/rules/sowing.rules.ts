import { nextPit, quanIndexOf, type Direction } from '../domain/board.js';
import type { OAnQuanBoard, OAnQuanRules, OAnQuanStep } from '../domain/state.js';
import { canCapture, hasStones } from './capture.rules.js';

/**
 * How many times one move may lift a fresh handful. Relays almost always die out within a few
 * laps; the cap only guarantees that a move ends.
 */
export const MAX_RELAYS = 200;

export interface SowingResult extends OAnQuanBoard {
  capturedDan: number;
  capturedQuan: number;
}

/**
 * Plays out one move on a copy of the board: sow the handful, then look at the pit after the
 * last stone.
 *
 * - A small square with stones is lifted and sown on in the same direction.
 * - A quan pit with anything in it ends the move.
 * - An empty pit followed by a pit with stones captures that pit, and so on for as long as
 *   empty and full pits alternate. A young quan cannot be captured and ends the move.
 * - Two empty pits in a row end the move.
 *
 * `steps`, when given, receives what happened in order.
 */
export function sow(
  rules: OAnQuanRules,
  board: OAnQuanBoard,
  pit: number,
  direction: Direction,
  steps?: OAnQuanStep[],
  maxRelays: number = MAX_RELAYS,
): SowingResult {
  const c = rules.cellsPerSide;
  const result: SowingResult = {
    pits: [...board.pits],
    quan: [...board.quan],
    capturedDan: 0,
    capturedQuan: 0,
  };
  const { pits, quan } = result;

  let position = pit;
  let relays = 0;
  for (;;) {
    let hand = pits[position] ?? 0;
    pits[position] = 0;
    steps?.push({ type: 'PICKUP', pit: position, count: hand });
    while (hand > 0) {
      position = nextPit(c, position, direction);
      pits[position] = (pits[position] ?? 0) + 1;
      hand -= 1;
      steps?.push({ type: 'SOW', pit: position });
    }

    const after = nextPit(c, position, direction);
    if (!hasStones(c, result, after)) {
      let empty = after;
      for (;;) {
        const target = nextPit(c, empty, direction);
        if (!canCapture(rules, result, target)) break;
        const dan = pits[target] ?? 0;
        const quanIndex = quanIndexOf(c, target);
        const tookQuan = quanIndex !== -1 && quan[quanIndex] === true;
        pits[target] = 0;
        if (tookQuan) quan[quanIndex] = false;
        result.capturedDan += dan;
        if (tookQuan) result.capturedQuan += 1;
        steps?.push({ type: 'CAPTURE', pit: target, dan, quan: tookQuan });
        empty = nextPit(c, target, direction);
        if (hasStones(c, result, empty)) break;
      }
      return result;
    }
    if (quanIndexOf(c, after) !== -1) return result;
    if (relays >= maxRelays) return result;
    relays += 1;
    position = after;
  }
}
