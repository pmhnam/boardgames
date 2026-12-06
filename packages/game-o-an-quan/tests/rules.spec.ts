import { describe, expect, it } from 'vitest';
import { cellsOf, nextPit, ownerOf, quanIndexOf, quanPits, ringSize } from '../src/domain/board.js';
import { OAnQuanRuleCodes } from '../src/domain/errors.js';
import type { OAnQuanStep } from '../src/domain/state.js';
import { canCapture, hasStones, isQuanNon } from '../src/rules/capture.rules.js';
import { areQuanPitsEmpty, sweep } from '../src/rules/end.rules.js';
import { getLegalMoves, validateMove } from '../src/rules/move.rules.js';
import { needsScatter, scatter } from '../src/rules/scatter.rules.js';
import { sow } from '../src/rules/sowing.rules.js';
import { leadingSeats, scoreOf, scoresOf } from '../src/scoring/score.js';
import { board, RULES } from './fixtures/states.js';

const NO_QUAN = [false, false];

describe('the ring', () => {
  it('has a quan pit at each end and five squares a side', () => {
    expect(ringSize(5)).toBe(12);
    expect(quanPits(5)).toEqual([0, 6]);
    expect(cellsOf(5, 0)).toEqual([1, 2, 3, 4, 5]);
    expect(cellsOf(5, 1)).toEqual([7, 8, 9, 10, 11]);
    expect([0, 3, 6, 9].map((pit) => quanIndexOf(5, pit))).toEqual([0, -1, 1, -1]);
    expect([0, 1, 5, 6, 7, 11].map((pit) => ownerOf(5, pit))).toEqual([-1, 0, 0, -1, 1, 1]);
  });

  it('wraps round in both directions', () => {
    expect(nextPit(5, 11, 'ccw')).toBe(0);
    expect(nextPit(5, 0, 'cw')).toBe(11);
    expect(nextPit(5, 3, 'ccw')).toBe(4);
    expect(nextPit(5, 3, 'cw')).toBe(2);
  });
});

describe('sowing', () => {
  it('drops one stone in each pit and stops at two empty pits', () => {
    const result = sow(RULES, board([0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 1, 'ccw');
    expect(result.pits).toEqual([0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.capturedDan).toBe(0);
    expect(result.capturedQuan).toBe(0);
  });

  it('goes the other way when asked', () => {
    const result = sow(RULES, board([0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0]), 3, 'cw');
    expect(result.pits).toEqual([0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('wraps past the end of the ring into the quan pit', () => {
    const result = sow(RULES, board([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]), 11, 'ccw');
    expect(result.pits).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('lifts the next square and sows on when it holds stones', () => {
    const steps: OAnQuanStep[] = [];
    const result = sow(RULES, board([0, 1, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0]), 1, 'ccw', steps);
    expect(result.pits).toEqual([0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0]);
    expect(steps).toEqual([
      { type: 'PICKUP', pit: 1, count: 1 },
      { type: 'SOW', pit: 2 },
      { type: 'PICKUP', pit: 3, count: 2 },
      { type: 'SOW', pit: 4 },
      { type: 'SOW', pit: 5 },
    ]);
  });

  it('stops in front of a quan pit that holds anything', () => {
    const withQuan = sow(RULES, board([0, 0, 0, 0, 1, 0, 0, 0, 3, 0, 0, 0]), 4, 'ccw');
    expect(withQuan.pits).toEqual([0, 0, 0, 0, 0, 1, 0, 0, 3, 0, 0, 0]);
    expect(withQuan.capturedDan).toBe(0);

    const dânOnly = sow(RULES, board([0, 0, 0, 0, 1, 0, 2, 0, 3, 0, 0, 0], NO_QUAN), 4, 'ccw');
    expect(dânOnly.pits).toEqual([0, 0, 0, 0, 0, 1, 2, 0, 3, 0, 0, 0]);
    expect(dânOnly.capturedDan).toBe(0);
  });

  it('sows into its own square on a full lap', () => {
    const result = sow(RULES, board([0, 12, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], NO_QUAN), 1, 'ccw');
    // Every pit gets one; pits 2 and 4 are then lifted in turn, and the dân in the quan pit stop it.
    expect(result.pits).toEqual([1, 1, 0, 2, 0, 2, 1, 1, 1, 1, 1, 1]);
  });

  it('gives up after the allowed number of fresh handfuls', () => {
    const start = board([0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0]);
    expect(sow(RULES, start, 1, 'ccw', undefined, 1).pits).toEqual([
      0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0,
    ]);
    expect(sow(RULES, start, 1, 'ccw', undefined, 0).pits).toEqual([
      0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0,
    ]);
  });

  it('does not change the board it is given', () => {
    const start = board([0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0]);
    sow(RULES, start, 1, 'ccw');
    expect(start.pits).toEqual([0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0]);
  });
});

describe('capturing', () => {
  it('takes the pit after an empty one', () => {
    const steps: OAnQuanStep[] = [];
    const result = sow(RULES, board([0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0]), 1, 'ccw', steps);
    expect(result.pits).toEqual([0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.capturedDan).toBe(3);
    expect(steps.at(-1)).toEqual({ type: 'CAPTURE', pit: 5, dan: 3, quan: false });
  });

  it('keeps taking while empty and full pits alternate', () => {
    const start = board([0, 1, 0, 0, 2, 0, 3, 0, 0, 0, 0, 0], [true, false]);
    const result = sow(RULES, start, 1, 'ccw');
    expect(result.pits).toEqual([0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.capturedDan).toBe(5);
    expect(result.capturedQuan).toBe(0);
  });

  it('takes a quan together with the dân in its pit', () => {
    const result = sow(RULES, board([0, 0, 0, 1, 0, 0, 6, 0, 0, 0, 0, 0]), 3, 'ccw');
    expect(result.pits).toEqual([0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
    expect(result.quan).toEqual([true, false]);
    expect(result.capturedDan).toBe(6);
    expect(result.capturedQuan).toBe(1);
  });

  it('leaves a young quan alone and ends the move', () => {
    const start = board([0, 0, 0, 1, 0, 0, 4, 0, 0, 0, 0, 0]);
    expect(isQuanNon(RULES, start, 6)).toBe(true);
    expect(canCapture(RULES, start, 6)).toBe(false);
    const result = sow(RULES, start, 3, 'ccw');
    expect(result.quan).toEqual([true, true]);
    expect(result.pits[6]).toBe(4);
    expect(result.capturedDan).toBe(0);
  });

  it('takes a young quan when the rule is off', () => {
    const rules = { ...RULES, quanNonRule: false };
    const start = board([0, 0, 0, 1, 0, 0, 4, 0, 0, 0, 0, 0]);
    expect(isQuanNon(rules, start, 6)).toBe(false);
    const result = sow(rules, start, 3, 'ccw');
    expect(result.quan).toEqual([true, false]);
    expect(result.capturedDan).toBe(4);
    expect(result.capturedQuan).toBe(1);
  });

  it('counts a quan as grown from the configured number of dân', () => {
    const start = board([0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0]);
    expect(isQuanNon(RULES, start, 6)).toBe(false);
    expect(isQuanNon({ ...RULES, quanNonMinDan: 6 }, start, 6)).toBe(true);
    // A quan pit whose quan is gone is an ordinary pit.
    expect(isQuanNon(RULES, board([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], NO_QUAN), 6)).toBe(false);
  });

  it('treats a quan pit as empty only without quan and dân', () => {
    expect(hasStones(5, board([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 0)).toBe(true);
    expect(hasStones(5, board([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], NO_QUAN), 0)).toBe(false);
    expect(hasStones(5, board([1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], NO_QUAN), 0)).toBe(true);
    expect(hasStones(5, board([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 3)).toBe(false);
  });
});

describe('choosing a square', () => {
  const start = board([0, 2, 0, 0, 1, 0, 0, 3, 0, 0, 0, 0]);

  it('offers each of the seat’s filled squares both ways', () => {
    expect(getLegalMoves(5, start, 0)).toEqual([
      { pit: 1, direction: 'ccw' },
      { pit: 1, direction: 'cw' },
      { pit: 4, direction: 'ccw' },
      { pit: 4, direction: 'cw' },
    ]);
    expect(getLegalMoves(5, start, 1).map((move) => move.pit)).toEqual([7, 7]);
  });

  it.each([
    [1, { valid: true }],
    [12, { code: OAnQuanRuleCodes.InvalidPit }],
    [-1, { code: OAnQuanRuleCodes.InvalidPit }],
    [1.5, { code: OAnQuanRuleCodes.InvalidPit }],
    [0, { code: OAnQuanRuleCodes.NotYourPit }],
    [6, { code: OAnQuanRuleCodes.NotYourPit }],
    [7, { code: OAnQuanRuleCodes.NotYourPit }],
    [2, { code: OAnQuanRuleCodes.EmptyPit }],
  ])('judges pit %s for the first seat', (pit, expected) => {
    expect(validateMove(RULES, start, 0, pit)).toMatchObject(expected);
  });
});

describe('refilling an empty side', () => {
  it('is needed only when every square of the side is empty', () => {
    const start = board([3, 0, 0, 0, 0, 0, 3, 0, 0, 1, 0, 0]);
    expect(needsScatter(5, start, 0)).toBe(true);
    expect(needsScatter(5, start, 1)).toBe(false);
  });

  it('pays one dân a square out of the captures', () => {
    const tallies = { capturedDan: [7, 4], capturedQuan: [1, 0], borrowed: [0, 0] };
    const result = scatter(5, [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0], tallies, 0);
    expect(result.pits).toEqual([0, 1, 1, 1, 1, 1, 0, 0, 0, 2, 0, 0]);
    expect(result).toMatchObject({ paid: 5, borrowed: 0 });
    expect(result.tallies).toEqual({ capturedDan: [2, 4], capturedQuan: [1, 0], borrowed: [0, 0] });
    expect(tallies.capturedDan).toEqual([7, 4]);
  });

  it('borrows what the captures do not cover', () => {
    const tallies = { capturedDan: [9, 2], capturedQuan: [0, 1], borrowed: [0, 1] };
    const result = scatter(5, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], tallies, 1);
    expect(result.pits).toEqual([0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1]);
    expect(result).toMatchObject({ paid: 2, borrowed: 3 });
    expect(result.tallies).toEqual({ capturedDan: [9, 0], capturedQuan: [0, 1], borrowed: [0, 4] });
  });
});

describe('the end', () => {
  it('comes when both quan pits hold nothing', () => {
    expect(areQuanPitsEmpty(5, board([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], NO_QUAN))).toBe(true);
    expect(areQuanPitsEmpty(5, board([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [true, false]))).toBe(
      false,
    );
    expect(areQuanPitsEmpty(5, board([0, 1, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0], NO_QUAN))).toBe(false);
  });

  it('gives each player the dân left on their own side', () => {
    const result = sweep(5, [2, 1, 0, 3, 0, 0, 4, 0, 5, 0, 0, 6]);
    expect(result.gathered).toEqual([4, 11]);
    expect(result.pits).toEqual([2, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0]);
  });
});

describe('scoring', () => {
  const tallies = { capturedDan: [12, 30], capturedQuan: [2, 0], borrowed: [3, 0] };

  it('counts dân, quan at their value, less what was borrowed', () => {
    expect(scoreOf(10, tallies, 0)).toBe(29);
    expect(scoreOf(10, tallies, 1)).toBe(30);
    expect(scoresOf(5, tallies)).toEqual([19, 30]);
  });

  it('finds the leader, or both seats when level', () => {
    expect(leadingSeats([29, 30])).toEqual([1]);
    expect(leadingSeats([31, 30])).toEqual([0]);
    expect(leadingSeats([30, 30])).toEqual([0, 1]);
  });
});
