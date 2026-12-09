import { describe, expect, it } from 'vitest';
import { inDictionary } from '../src/dictionary/lookup.js';
import { NoiTuRuleCodes } from '../src/index.js';
import { P1, P2, P3, at, engine, newState, play, refusal, stateAt } from './fixtures/states.js';

describe('going out', () => {
  it('times the speaker out once their clock has run, not before', () => {
    const state = stateAt(['học sinh'], P1);
    expect(refusal(state, P2, { type: 'TIMEOUT' }, 19.999)).toBe(NoiTuRuleCodes.NotDue);
    const after = play(state, P2, { type: 'TIMEOUT' }, 20);
    expect(after.eliminations).toEqual([{ playerId: P1, reason: 'TIMEOUT', atLink: 1 }]);
  });

  it('lets the speaker give up', () => {
    const after = play(stateAt(['học sinh'], P1), P1, { type: 'GIVE_UP' }, 3);
    expect(after.eliminations).toEqual([{ playerId: P1, reason: 'GIVE_UP', atLink: 1 }]);
    expect(refusal(stateAt(['học sinh'], P1), P2, { type: 'GIVE_UP' })).toBe(
      NoiTuRuleCodes.NotYourTurn,
    );
  });

  it('hands the next player a freshly drawn dictionary word and a fresh clock', () => {
    const after = play(stateAt(['học sinh'], P1), P1, { type: 'GIVE_UP' }, 3);
    const start = after.chain.at(-1)!;
    expect(start.playerId).toBeNull();
    expect(start.word).not.toBe('học sinh');
    expect(inDictionary(start.word)).toBe(true);
    expect(after.speakerId).toBe(P2);
    expect(after.turnDeadline).toBe(at(23));
    expect(after.startDraws).toBe(2);
  });

  it('skips players who are out', () => {
    let state = play(stateAt(['học sinh'], P2), P2, { type: 'GIVE_UP' });
    expect(state.speakerId).toBe(P3);
    expect(refusal(state, P2, { type: 'VOTE', accept: true })).toBe(NoiTuRuleCodes.Eliminated);
    state = { ...state, chain: [{ word: 'học sinh', playerId: null, viaVote: false }] };
    state = play(state, P3, { type: 'SAY', word: 'sinh viên' });
    expect(state.speakerId).toBe(P1);
  });

  it('ends with the last player in as the winner, scored by words said', () => {
    let state = stateAt(['học sinh'], P1, { players: 2 });
    state = play(state, P1, { type: 'SAY', word: 'sinh viên' });
    state = play(state, P2, { type: 'GIVE_UP' });
    expect(engine.getGameStatus(state)).toBe('finished');
    expect(engine.getCurrentPlayerIds(state)).toEqual([]);
    expect(engine.getDeadline(state)).toBeNull();
    expect(engine.getResult(state)).toEqual({ winnerPlayerIds: [P1], scores: { p1: 1, p2: 0 } });
    expect(refusal(state, P1, { type: 'SAY', word: 'viên chức' })).toBe(NoiTuRuleCodes.GameOver);
  });

  it('starts from a drawn word, with a seat chosen by the seed', () => {
    const state = newState({ seed: 'start' });
    expect(state.chain).toHaveLength(1);
    expect(inDictionary(state.chain[0]!.word)).toBe(true);
    expect(state.playerIds).toContain(state.speakerId);
    expect(state.turnDeadline).toBe(at(20));
    expect(newState({ seed: 'start' })).toEqual(state);
  });
});
