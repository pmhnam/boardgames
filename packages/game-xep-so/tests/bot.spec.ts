import { BOT_LEVELS, createSeededRandom, type BotLevel } from '@bgp/game-core';
import { playBotMatch } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { XepSoBot, type XepSoState } from '../src/index.js';
import { P1, engine, play, refusal, stateWith } from './fixtures/states.js';

function choose(state: XepSoState, level: BotLevel, seed = 'x') {
  const action = XepSoBot.chooseAction({
    view: engine.getPublicView(state, { type: 'player', playerId: P1 }),
    playerId: P1,
    level,
    random: createSeededRandom(seed),
  });
  expect(refusal(state, P1, action)).toBeNull();
  return action;
}

describe('Xếp Số bot', () => {
  it.each(BOT_LEVELS)(
    '%s plays only legal moves, to the end',
    (level) => {
      const { state } = playBotMatch(engine, XepSoBot, {
        seed: `b-${level}`,
        levels: [level, level],
      });
      expect(engine.getGameStatus(state)).toBe('finished');
    },
    60_000,
  );

  it('opens only with enough points', () => {
    const short = stateWith({ racks: ['l1 l2 l3 w9', 'p1'], opened: [] });
    expect(choose(short, 'hard')).toEqual({ type: 'DRAW' });
    const enough = stateWith({ racks: ['l1 l2 l3 s9 l9 w9', 'p1'], opened: [] });
    expect(choose(enough, 'hard').type).toBe('PLAY');
  });

  it('opens with a wild when it must', () => {
    const state = stateWith({ racks: ['s11 s12 * l2', 'p1'], opened: [] });
    expect(choose(state, 'normal').type).toBe('PLAY');
  });

  it('adds single tiles from normal up, and rearranges at hard only', () => {
    const addOn = stateWith({ racks: ['s7 s8 l1', 'p1'], table: ['s4 s5 s6'] });
    expect(choose(addOn, 'easy', 'y')).toEqual({ type: 'DRAW' });
    expect(choose(addOn, 'normal')).toEqual(play('s4 s5 s6 s7 s8'));

    const apart = stateWith({ racks: ['w6 l1', 'p1'], table: ['s3 s4 s5 s6', 'l6 l7 l8 l9'] });
    expect(choose(apart, 'normal')).toEqual({ type: 'DRAW' });
    expect(choose(apart, 'hard').type).toBe('PLAY');
  });

  it('leaves alone the sets it does not need', () => {
    const state = stateWith({
      racks: ['s7 l1', 'p1'],
      table: ['p9 p10 p11', 's4 s5 s6', 'w9 w10 w11', 'l9 l10 l11'],
    });
    const action = choose(state, 'hard');
    const table = action.type === 'PLAY' ? action.table.map((set) => set.join()) : [];
    for (const set of [state.table[0], state.table[2], state.table[3]]) {
      expect(table).toContain(set?.join());
    }
  });

  it('keeps a wild for later, unless it goes out with it', () => {
    const state = stateWith({ racks: ['* l1', 'p1'], table: ['s4 s5 s6'] });
    expect(choose(state, 'hard')).toEqual({ type: 'DRAW' });
    const last = stateWith({ racks: ['*', 'p1'], table: ['s4 s5 s6'] });
    expect(choose(last, 'hard').type).toBe('PLAY');
  });

  it('passes when the pool is empty and nothing fits', () => {
    const state = stateWith({ racks: ['l1', 'p1'], table: ['s4 s5 s6'], pool: '' });
    for (const level of BOT_LEVELS) expect(choose(state, level)).toEqual({ type: 'PASS' });
  });
});
