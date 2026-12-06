import { describe, expect, it } from 'vitest';
import { DEFAULT_TIM_SO_CONFIG } from '../src/index.js';
import { engine, newState, SMALL_CONFIG } from './fixtures/states.js';

describe('parseConfig', () => {
  it('accepts the default', () => {
    expect(engine.parseConfig(DEFAULT_TIM_SO_CONFIG)).toEqual({
      ok: true,
      config: DEFAULT_TIM_SO_CONFIG,
    });
  });

  it.each<[string, unknown]>([
    ['not an object', 'nope'],
    ['no boards', { boards: [], defaultCount: 100 }],
    ['boards that are not a list', { boards: 'all', defaultCount: 100 }],
    ['too many boards', { boards: Array.from({ length: 9 }, (_, i) => ({ count: i + 2, columns: 2 })), defaultCount: 2 }],
    ['a board that is not an object', { boards: [100], defaultCount: 100 }],
    ['a board of one number', { boards: [{ count: 1, columns: 2 }], defaultCount: 1 }],
    ['a board too large', { boards: [{ count: 401, columns: 10 }], defaultCount: 401 }],
    ['a fractional count', { boards: [{ count: 9.5, columns: 3 }], defaultCount: 9.5 }],
    ['too few columns', { boards: [{ count: 10, columns: 1 }], defaultCount: 10 }],
    ['too many columns', { boards: [{ count: 100, columns: 21 }], defaultCount: 100 }],
    [
      'two boards of the same count',
      { boards: [{ count: 50, columns: 5 }, { count: 50, columns: 10 }], defaultCount: 50 },
    ],
    ['a default that is not on offer', { ...DEFAULT_TIM_SO_CONFIG, defaultCount: 30 }],
  ])('rejects %s', (_label, raw) => {
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('copies the boards rather than keeping the input, and drops unknown fields', () => {
    const boards = [{ count: 20, columns: 4, colour: 'red' }];
    const parsed = engine.parseConfig({ boards, defaultCount: 20, extra: true });
    expect(parsed).toEqual({
      ok: true,
      config: { boards: [{ count: 20, columns: 4 }], defaultCount: 20 },
    });
    expect(parsed.ok && parsed.config.boards).not.toBe(boards);
  });
});

describe('parseSettings', () => {
  it('defaults to the config default', () => {
    for (const raw of [undefined, null, {}]) {
      expect(engine.parseSettings(raw, DEFAULT_TIM_SO_CONFIG)).toEqual({
        ok: true,
        settings: { count: 100 },
      });
    }
  });

  it('accepts a board on offer and nothing else', () => {
    expect(engine.parseSettings({ count: 50 }, DEFAULT_TIM_SO_CONFIG)).toEqual({
      ok: true,
      settings: { count: 50 },
    });
    expect(engine.parseSettings({ count: 30 }, DEFAULT_TIM_SO_CONFIG).ok).toBe(false);
    expect(engine.parseSettings({ count: '50' }, DEFAULT_TIM_SO_CONFIG).ok).toBe(false);
    expect(engine.parseSettings('50', DEFAULT_TIM_SO_CONFIG).ok).toBe(false);
  });
});

describe('a non-default config', () => {
  it('sets up the board the host picked', () => {
    const state = newState({ config: SMALL_CONFIG, count: 4 });
    expect(state.columns).toBe(2);
    expect([...state.cells].sort()).toEqual([1, 2, 3, 4]);
  });
});
