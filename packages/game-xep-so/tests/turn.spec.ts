import { describe, expect, it } from 'vitest';
import {
  P1,
  P2,
  P3,
  act,
  at,
  engine,
  ids,
  newState,
  play,
  refusal,
  stateWith,
} from './fixtures/states.js';

describe('drawing', () => {
  it('takes the last tile of the pool and ends the turn', () => {
    const state = stateWith({ racks: ['l1', 's7'], pool: 'w1 w2' });
    const next = act(state, P1, { type: 'DRAW' });
    expect(next.racks[P1]).toEqual(ids('l1 w2'));
    expect(next.pool).toEqual(ids('w1'));
    expect(next.activePlayerId).toBe(P2);
    expect(next.lastMove).toEqual({
      type: 'DRAW',
      playerId: P1,
      tileId: ids('w2')[0],
      timedOut: false,
    });
  });

  it('is refused once the pool is empty, and passing until then', () => {
    expect(refusal(stateWith({ racks: ['l1', 's7'], pool: '' }), P1, { type: 'DRAW' })).toBe(
      'POOL_EMPTY',
    );
    expect(refusal(stateWith({ racks: ['l1', 's7'] }), P1, { type: 'PASS' })).toBe(
      'POOL_NOT_EMPTY',
    );
  });
});

describe('the end', () => {
  it('comes when a rack is empty: the winner gains what the others hold', () => {
    const state = stateWith({ racks: ['s7', 'l1 l13', '* w2'], table: ['s4 s5 s6'] });
    const over = act(state, P1, play('s4 s5 s6 s7'));
    expect(over.ending).toBe('RACK_EMPTY');
    expect(over.turnDeadline).toBeNull();
    expect(engine.getGameStatus(over)).toBe('finished');
    expect(engine.getCurrentPlayerIds(over)).toEqual([]);
    expect(engine.getResult(over)).toEqual({
      winnerPlayerIds: [P1],
      scores: { [P1]: 46, [P2]: -14, [P3]: -32 },
    });
    expect(refusal(over, P2, { type: 'DRAW' })).toBe('GAME_NOT_PLAYING');
  });

  it('comes when everyone passes in a row: the smallest rack wins', () => {
    let state = stateWith({ racks: ['l5', 'l1 l2', 'w9'], pool: '' });
    state = act(state, P1, { type: 'PASS' });
    state = act(state, P2, { type: 'PASS' });
    expect(engine.getResult(state)).toBeNull();
    state = act(state, P3, { type: 'PASS' });
    expect(state.ending).toBe('STUCK');
    expect(engine.getResult(state)).toEqual({
      winnerPlayerIds: [P2],
      scores: { [P1]: -2, [P2]: 8, [P3]: -6 },
    });
  });

  it('is put off by anyone playing between the passes', () => {
    let state = stateWith({ racks: ['l5', 's7 l1'], table: ['s4 s5 s6'], pool: '' });
    state = act(state, P1, { type: 'PASS' });
    state = act(state, P2, play('s4 s5 s6 s7'));
    expect(state.passes).toBe(0);
    state = act(state, P1, { type: 'PASS' });
    expect(state.ending).toBeNull();
  });

  it('is shared by equal racks', () => {
    const state = stateWith({ racks: ['l5', 'w5', 's10'], pool: '', passes: 2 });
    const over = act(state, P1, { type: 'PASS' });
    expect(engine.getResult(over)).toEqual({
      winnerPlayerIds: [P1, P2],
      scores: { [P1]: 2, [P2]: 2, [P3]: -5 },
    });
  });
});

describe('the clock', () => {
  it('gives each turn its time, from the start and from every move', () => {
    const state = newState({ turnSeconds: 60 });
    expect(state.turnDeadline).toBe(at(60));
    const next = act(state, state.activePlayerId, { type: 'DRAW' }, 25);
    expect(engine.getDeadline(next)).toEqual({
      at: at(85),
      playerId: next.activePlayerId,
      action: { type: 'TIMEOUT' },
    });
  });

  it('draws for a player who runs out of time, and no sooner', () => {
    const state = newState({ turnSeconds: 60 });
    const active = state.activePlayerId;
    expect(refusal(state, active, { type: 'TIMEOUT' }, 59)).toBe('NOT_DUE');
    expect(refusal(state, active, { type: 'DRAW' }, 60)).toBe('TIME_UP');
    const next = act(state, active, { type: 'TIMEOUT' }, 60);
    expect(next.racks[active]).toHaveLength(15);
    expect(next.lastMove).toMatchObject({ type: 'DRAW', timedOut: true });
  });

  it('passes for them when the pool is empty', () => {
    const state = stateWith({ racks: ['l5', 'w5'], pool: '' });
    const next = act(state, P1, { type: 'TIMEOUT' }, 120);
    expect(next.passes).toBe(1);
    expect(next.lastMove).toEqual({ type: 'PASS', playerId: P1, timedOut: true });
  });

  it('is absent from a room that plays without one', () => {
    const state = newState({ turnSeconds: 0 });
    expect(state.turnDeadline).toBeNull();
    expect(engine.getDeadline(state)).toBeNull();
    expect(refusal(state, state.activePlayerId, { type: 'TIMEOUT' }, 9999)).toBe('NOT_DUE');
    expect(act(state, state.activePlayerId, { type: 'DRAW' }, 9999).turnDeadline).toBeNull();
  });
});

describe('parseAction', () => {
  it('copies only the fields it knows', () => {
    expect(engine.parseAction({ type: 'PLAY', table: [['a', 'b']], points: 99 })).toEqual({
      ok: true,
      action: { type: 'PLAY', table: [['a', 'b']] },
    });
    for (const type of ['DRAW', 'PASS', 'TIMEOUT']) {
      expect(engine.parseAction({ type, tileId: 'x' })).toEqual({ ok: true, action: { type } });
    }
  });

  it.each([
    ['nothing', null],
    ['an unknown type', { type: 'STEAL' }],
    ['no table', { type: 'PLAY' }],
    ['a table that is not lists', { type: 'PLAY', table: ['sun-1-1'] }],
    ['ids that are not strings', { type: 'PLAY', table: [[1, 2, 3]] }],
    ['an endless id', { type: 'PLAY', table: [['x'.repeat(500)]] }],
    ['too many sets', { type: 'PLAY', table: Array.from({ length: 500 }, () => []) }],
    ['too many tiles', { type: 'PLAY', table: [Array.from({ length: 500 }, () => 'a')] }],
  ])('refuses %s', (_, raw) => {
    expect(engine.parseAction(raw).ok).toBe(false);
  });
});
