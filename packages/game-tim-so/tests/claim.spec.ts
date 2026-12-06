import { describe, expect, it } from 'vitest';
import { TimSoRuleCodes } from '../src/index.js';
import { claimInOrder, context, engine, newState, P1, P2, P3 } from './fixtures/states.js';

function codeOf(state: Parameters<typeof engine.validateAction>[0], playerId: string, n: number) {
  const result = engine.validateAction(state, { type: 'CLAIM', number: n }, context(playerId));
  return result.valid ? null : result.code;
}

describe('parseAction', () => {
  it('accepts a claim and copies only the fields it knows', () => {
    expect(engine.parseAction({ type: 'CLAIM', number: 3, extra: 'x' })).toEqual({
      ok: true,
      action: { type: 'CLAIM', number: 3 },
    });
  });

  it.each<[string, unknown]>([
    ['not an object', 7],
    ['no type', { number: 1 }],
    ['an unknown type', { type: 'PASS' }],
    ['no number', { type: 'CLAIM' }],
    ['a fractional number', { type: 'CLAIM', number: 1.5 }],
    ['a number as text', { type: 'CLAIM', number: '1' }],
  ])('rejects %s', (_label, raw) => {
    expect(engine.parseAction(raw).ok).toBe(false);
  });
});

describe('claiming a number', () => {
  it('lets any player circle the next number: there are no turns', () => {
    const state = newState({ players: 3 });
    for (const playerId of [P1, P2, P3]) expect(codeOf(state, playerId, 1)).toBeNull();
  });

  it('lets the same player circle several numbers running', () => {
    const state = claimInOrder(newState(), [P2, P2, P2]);
    expect(state.owners.slice(0, 4)).toEqual([P2, P2, P2, null]);
  });

  it('records who circled the number and moves on to the next', () => {
    const state = claimInOrder(newState(), [P1, P2]);
    expect(state.owners.slice(0, 3)).toEqual([P1, P2, null]);
    expect(state.lastClaim).toEqual({ number: 2, playerId: P2 });
    expect(engine.getPublicView(state, { type: 'spectator' }).next).toBe(3);
  });

  it('refuses a number that is not yet due', () => {
    expect(codeOf(newState(), P1, 2)).toBe(TimSoRuleCodes.NotNextNumber);
  });

  it('refuses a number someone already circled, even to whoever circled it', () => {
    const state = claimInOrder(newState(), [P1]);
    expect(codeOf(state, P2, 1)).toBe(TimSoRuleCodes.AlreadyClaimed);
    expect(codeOf(state, P1, 1)).toBe(TimSoRuleCodes.AlreadyClaimed);
  });

  it.each([0, -1, 7])('refuses %i, which is not on the sheet', (number) => {
    expect(codeOf(newState(), P1, number)).toBe(TimSoRuleCodes.NumberOutOfRange);
  });

  it('refuses someone who is not playing', () => {
    expect(codeOf(newState(), 'stranger', 1)).toBe(TimSoRuleCodes.NotAPlayer);
  });

  it('refuses everything once the sheet is done', () => {
    const state = claimInOrder(newState({ count: 4 }), [P1, P2, P1, P2]);
    expect(codeOf(state, P1, 4)).toBe(TimSoRuleCodes.GameNotPlaying);
    expect(codeOf(state, P1, 5)).toBe(TimSoRuleCodes.GameNotPlaying);
  });

  it('throws the rule code when an illegal claim is applied', () => {
    expect(() =>
      engine.applyAction(newState(), { type: 'CLAIM', number: 3 }, context(P1)),
    ).toThrowError(expect.objectContaining({ code: TimSoRuleCodes.NotNextNumber }));
  });

  it('does not change the state it was given', () => {
    const state = newState();
    const before = JSON.stringify(state);
    const after = engine.applyAction(state, { type: 'CLAIM', number: 1 }, context(P1));
    expect(JSON.stringify(state)).toBe(before);
    expect(after.owners).not.toBe(state.owners);
    expect(after.cells).toEqual(state.cells);
  });
});
