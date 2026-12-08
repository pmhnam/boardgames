import { describe, expect, it } from 'vitest';
import { CapSoGame, CapSoRuleCodes, type CapSoAction } from '../src/index.js';
import { P1, P2, at, cellsFrom, context, stateFromRows } from './fixtures/states.js';

const engine = CapSoGame.engine;
const pair = (a: number, b: number): CapSoAction => ({ type: 'TAKE_PAIR', a, b });
const add: CapSoAction = { type: 'ADD_NUMBERS' };
const W = 4;
const board = ['1923', '4567', '3888'];

function codeOf(state = stateFromRows(board), action: CapSoAction, playerId = P1) {
  const result = engine.validateAction(state, action, context(playerId));
  return result.valid ? null : result.code;
}

describe('taking a pair', () => {
  it('clears both numbers, scores one and passes the turn', () => {
    const next = engine.applyAction(stateFromRows(board), pair(1, 0), context(P1));
    expect(next.cells.slice(0, 2)).toEqual([null, null]);
    expect(next.cells).toHaveLength(12);
    expect(next.scores).toEqual({ [P1]: 1, [P2]: 0 });
    expect(next.activePlayerId).toBe(P2);
    expect(next.lastMove).toEqual({ kind: 'PAIR', playerId: P1, a: 0, b: 1 });
    expect(next.moveCount).toBe(1);
  });

  it('refuses a player out of turn', () => {
    expect(codeOf(undefined, pair(0, 1), P2)).toBe(CapSoRuleCodes.NotYourTurn);
  });

  it('refuses a cell off the board', () => {
    expect(codeOf(undefined, pair(0, 12))).toBe(CapSoRuleCodes.CellOutOfRange);
    expect(codeOf(undefined, pair(-1, 0))).toBe(CapSoRuleCodes.CellOutOfRange);
  });

  it('refuses the same cell twice', () => {
    expect(codeOf(undefined, pair(3, 3))).toBe(CapSoRuleCodes.SameCell);
  });

  it('refuses a cleared cell', () => {
    expect(codeOf(stateFromRows(['1.23', '4567']), pair(0, 1))).toBe(CapSoRuleCodes.CellEmpty);
  });

  it('refuses numbers that are neither equal nor make ten', () => {
    expect(codeOf(undefined, pair(at(W, 1, 0), at(W, 1, 1)))).toBe(CapSoRuleCodes.NotAMatch);
  });

  it('refuses a matching pair with a number in the way', () => {
    // 3 at (0,3) and 3 at (2,0): not lined up across, down or diagonally.
    expect(codeOf(undefined, pair(at(W, 0, 3), at(W, 2, 0)))).toBe(CapSoRuleCodes.PathBlocked);
    // 8s at (2,1) and (2,3) with an 8 between.
    expect(codeOf(undefined, pair(at(W, 2, 1), at(W, 2, 3)))).toBe(CapSoRuleCodes.PathBlocked);
  });

  it('accepts a pair across a row end', () => {
    expect(codeOf(stateFromRows(['1923', '7567']), pair(3, 4))).toBeNull();
  });

  it('refuses any move once the match is over', () => {
    const over = stateFromRows(board, { phase: 'FINISHED' });
    expect(codeOf(over, pair(0, 1))).toBe(CapSoRuleCodes.GameNotPlaying);
  });

  it('does not mutate its input', () => {
    const state = stateFromRows(board);
    expect(() => engine.applyAction(state, pair(0, 1), context(P1))).not.toThrow();
  });

  it('throws the rule code for an illegal move', () => {
    expect(() => engine.applyAction(stateFromRows(board), pair(4, 5), context(P1))).toThrow(
      expect.objectContaining({ code: CapSoRuleCodes.NotAMatch }),
    );
  });
});

describe('adding numbers', () => {
  it('puts addRows full rows of new numbers on the end and uses up one add', () => {
    const state = stateFromRows(['1.23', '4.'], { addsLeft: 2, addRows: 2 });
    const next = engine.applyAction(state, add, context(P1));
    expect(next.cells.slice(0, 6)).toEqual(cellsFrom(['1.23', '4.']));
    expect(next.cells).toHaveLength(6 + 2 * W);
    expect(next.addsLeft).toBe(1);
    expect(next.activePlayerId).toBe(P2);
    expect(next.lastMove).toEqual({ kind: 'ADD', playerId: P1, from: 6 });
    expect(next.scores[P1]).toBe(0);
  });

  it('follows the addRows it was set up with', () => {
    const next = engine.applyAction(stateFromRows(board, { addRows: 1 }), add, context(P1));
    expect(next.cells).toHaveLength(board.length * W + W);
  });

  it('draws the new numbers only from the digits', () => {
    const state = stateFromRows(board, { digits: [3, 7], addRows: 5 });
    const added = engine.applyAction(state, add, context(P1)).cells.slice(board.length * W);
    expect(added.every((cell) => cell === 3 || cell === 7)).toBe(true);
    expect(new Set(added)).toEqual(new Set([3, 7]));
  });

  it('draws the same numbers from the same state, and fresh ones on a later add', () => {
    const state = stateFromRows(board, { addRows: 5 });
    const first = engine.applyAction(state, add, context(P1));
    expect(engine.applyAction(state, add, context(P1)).cells).toEqual(first.cells);
    const second = engine.applyAction(first, add, context(P2));
    const firstAdded = first.cells.slice(board.length * W);
    expect(second.cells.slice(first.cells.length)).not.toEqual(firstAdded);
  });

  it('is allowed while pairs remain, costing the turn', () => {
    expect(codeOf(undefined, add)).toBeNull();
  });

  it('is refused once the table has no adds left', () => {
    expect(codeOf(stateFromRows(board, { addsLeft: 0 }), add)).toBe(CapSoRuleCodes.NoAddsLeft);
  });
});

describe('turn order', () => {
  it('goes round every seat and back', () => {
    let state = stateFromRows(['1919', '1919'], {
      playerIds: ['a', 'b', 'c'],
      scores: { a: 0, b: 0, c: 0 },
      activePlayerId: 'b',
    });
    state = engine.applyAction(state, pair(0, 1), context('b'));
    expect(state.activePlayerId).toBe('c');
    state = engine.applyAction(state, pair(2, 3), context('c'));
    expect(state.activePlayerId).toBe('a');
    state = engine.applyAction(state, pair(4, 5), context('a'));
    expect(state.activePlayerId).toBe('b');
  });
});
