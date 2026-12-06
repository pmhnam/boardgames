import { describe, expect, it } from 'vitest';
import { claimInOrder, engine, newState, P1, P2, P3 } from './fixtures/states.js';

describe('the end of the match', () => {
  it('goes on until the last number is circled', () => {
    const state = claimInOrder(newState(), [P1, P1, P1, P1, P1]);
    expect(engine.getGameStatus(state)).toBe('playing');
    expect(engine.getResult(state)).toBeNull();
    expect(engine.getPublicView(state, { type: 'spectator' }).winnerPlayerIds).toEqual([]);
  });

  it('ends with the last number, and whoever circled the most wins', () => {
    const state = claimInOrder(newState(), [P1, P2, P2, P1, P2, P2]);
    expect(engine.getGameStatus(state)).toBe('finished');
    expect(engine.getCurrentPlayerIds(state)).toEqual([]);
    expect(engine.getResult(state)).toEqual({
      winnerPlayerIds: [P2],
      scores: { [P1]: 2, [P2]: 4 },
    });
  });

  it('shares the win between players tied on the most numbers', () => {
    const state = claimInOrder(newState({ players: 3 }), [P1, P3, P1, P3, P2, P2]);
    expect(engine.getResult(state)).toEqual({
      winnerPlayerIds: [P1, P2, P3],
      scores: { [P1]: 2, [P2]: 2, [P3]: 2 },
    });
  });

  it('scores a player who circled nothing as zero', () => {
    const state = claimInOrder(newState({ players: 3, count: 4 }), [P1, P1, P2, P1]);
    expect(engine.getResult(state)).toEqual({
      winnerPlayerIds: [P1],
      scores: { [P1]: 3, [P2]: 1, [P3]: 0 },
    });
  });
});
