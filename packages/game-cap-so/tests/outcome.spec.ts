import { describe, expect, it } from 'vitest';
import { CapSoGame, type CapSoAction } from '../src/index.js';
import { P1, P2, context, stateFromRows } from './fixtures/states.js';

const engine = CapSoGame.engine;
const pair = (a: number, b: number): CapSoAction => ({ type: 'TAKE_PAIR', a, b });

describe('the end of a match', () => {
  it('ends when the board is cleared, and the most pairs wins', () => {
    const state = stateFromRows(['19..'], { scores: { [P1]: 2, [P2]: 2 } });
    const end = engine.applyAction(state, pair(0, 1), context(P1));
    expect(engine.getGameStatus(end)).toBe('finished');
    expect(engine.getCurrentPlayerIds(end)).toEqual([]);
    expect(engine.getResult(end)).toEqual({
      winnerPlayerIds: [P1],
      scores: { [P1]: 3, [P2]: 2 },
    });
  });

  it('ends when nothing pairs and no adds are left', () => {
    const state = stateFromRows(['1912', '3...'], { addsLeft: 0 });
    const end = engine.applyAction(state, pair(0, 1), context(P1));
    expect(end.phase).toBe('FINISHED');
  });

  it('goes on when nothing pairs but an add is left', () => {
    const state = stateFromRows(['1912', '3...'], { addsLeft: 1 });
    const next = engine.applyAction(state, pair(0, 1), context(P1));
    expect(next.phase).toBe('PLAYING');
    expect(engine.getCurrentPlayerIds(next)).toEqual([P2]);
  });

  it('ends after the last add if that still leaves nothing to pair', () => {
    // 1 2 3 on a board five wide becomes 1 2 3 1 2 / 3: nothing lines up with its match.
    const state = stateFromRows(['123'], { columns: 5, addsLeft: 1 });
    const end = engine.applyAction(state, { type: 'ADD_NUMBERS' }, context(P1));
    expect(end.cells).toEqual([1, 2, 3, 1, 2, 3]);
    expect(end.phase).toBe('FINISHED');
    expect(end.winnerPlayerIds).toEqual([P1, P2]);
  });

  it('shares the win on a tie', () => {
    const state = stateFromRows(['55..'], { scores: { [P1]: 1, [P2]: 2 } });
    const end = engine.applyAction(state, pair(0, 1), context(P1));
    expect(end.winnerPlayerIds).toEqual([P1, P2]);
  });

  it('has no result while playing', () => {
    expect(engine.getResult(stateFromRows(['1919']))).toBeNull();
  });
});
