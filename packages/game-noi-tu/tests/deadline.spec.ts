import { describe, expect, it } from 'vitest';
import { P1, P2, P3, at, engine, play, stateAt } from './fixtures/states.js';

describe('the clock the platform keeps', () => {
  it('is the speaker’s turn while they think', () => {
    expect(engine.getDeadline(stateAt(['học sinh'], P1))).toEqual({
      at: at(20),
      playerId: P1,
      action: { type: 'TIMEOUT' },
    });
  });

  it('is the vote’s while a word is put to it, named for a voter still to vote', () => {
    let state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: 'sinh mèo' }, 2);
    expect(engine.getDeadline(state)).toMatchObject({ at: at(17), playerId: P2 });
    expect(engine.getCurrentPlayerIds(state)).toEqual([P2, P3]);
    state = play(state, P2, { type: 'VOTE', accept: false }, 3);
    expect(engine.getDeadline(state)).toMatchObject({ at: at(17), playerId: P3 });
  });
});
