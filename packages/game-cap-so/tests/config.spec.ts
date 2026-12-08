import { describe, expect, it } from 'vitest';
import { playBotMatch, seats } from '@bgp/game-core/testing';
import { CapSoBot, CapSoGame, DEFAULT_CAP_SO_CONFIG, type CapSoConfig } from '../src/index.js';

const engine = CapSoGame.engine;

describe('parseConfig', () => {
  it('accepts the default', () => {
    expect(engine.parseConfig(DEFAULT_CAP_SO_CONFIG)).toEqual({
      ok: true,
      config: DEFAULT_CAP_SO_CONFIG,
    });
  });

  it.each<[string, unknown]>([
    ['not an object', 'nope'],
    ['too few columns', { ...DEFAULT_CAP_SO_CONFIG, columns: 2 }],
    ['too many columns', { ...DEFAULT_CAP_SO_CONFIG, columns: 13 }],
    ['fractional columns', { ...DEFAULT_CAP_SO_CONFIG, columns: 8.5 }],
    ['too few numbers', { ...DEFAULT_CAP_SO_CONFIG, initialCount: 1 }],
    ['too many numbers', { ...DEFAULT_CAP_SO_CONFIG, initialCount: 201 }],
    ['no digits', { ...DEFAULT_CAP_SO_CONFIG, digits: [] }],
    ['a digit out of range', { ...DEFAULT_CAP_SO_CONFIG, digits: [0, 1] }],
    ['a repeated digit', { ...DEFAULT_CAP_SO_CONFIG, digits: [1, 1, 2] }],
    ['no add rows', { ...DEFAULT_CAP_SO_CONFIG, addRows: 0 }],
    ['too many add rows', { ...DEFAULT_CAP_SO_CONFIG, addRows: 6 }],
    ['missing add rows', { ...DEFAULT_CAP_SO_CONFIG, addRows: undefined }],
    ['too many adds', { ...DEFAULT_CAP_SO_CONFIG, maxAdds: 11 }],
    ['default above max', { ...DEFAULT_CAP_SO_CONFIG, defaultAdds: 9, maxAdds: 8 }],
  ])('rejects %s', (_label, raw) => {
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('copies the digits rather than keeping the input', () => {
    const digits = [1, 9];
    const parsed = engine.parseConfig({ ...DEFAULT_CAP_SO_CONFIG, digits });
    expect(parsed.ok && parsed.config.digits).not.toBe(digits);
  });
});

describe('parseSettings', () => {
  it('defaults to the config adds', () => {
    expect(engine.parseSettings(undefined, DEFAULT_CAP_SO_CONFIG)).toEqual({
      ok: true,
      settings: { adds: 5 },
    });
    expect(engine.parseSettings({}, DEFAULT_CAP_SO_CONFIG)).toEqual({
      ok: true,
      settings: { adds: 5 },
    });
  });

  it('accepts 0 to maxAdds and nothing else', () => {
    expect(engine.parseSettings({ adds: 0 }, DEFAULT_CAP_SO_CONFIG).ok).toBe(true);
    expect(engine.parseSettings({ adds: 8 }, DEFAULT_CAP_SO_CONFIG).ok).toBe(true);
    expect(engine.parseSettings({ adds: 9 }, DEFAULT_CAP_SO_CONFIG).ok).toBe(false);
    expect(engine.parseSettings({ adds: -1 }, DEFAULT_CAP_SO_CONFIG).ok).toBe(false);
    expect(engine.parseSettings({ adds: '3' }, DEFAULT_CAP_SO_CONFIG).ok).toBe(false);
  });
});

describe('a non-default config', () => {
  const config: CapSoConfig = {
    columns: 6,
    initialCount: 18,
    digits: [1, 9, 5],
    addRows: 1,
    defaultAdds: 2,
    maxAdds: 3,
  };

  it('sets up the board it describes', () => {
    const state = engine.createInitialState({
      gameId: 'g',
      players: seats(3),
      seed: 'cfg',
      config,
      settings: { adds: 3 },
    });
    expect(state.columns).toBe(6);
    expect(state.cells).toHaveLength(18);
    expect(state.cells.every((cell) => cell === 1 || cell === 9 || cell === 5)).toBe(true);
    expect(state.addsLeft).toBe(3);
    expect(state.addRows).toBe(1);
    expect(state.digits).toEqual([1, 9, 5]);
  });

  it('plays to the end', () => {
    const { state } = playBotMatch(engine, CapSoBot, {
      seed: 'cfg',
      levels: ['normal', 'normal'],
      config,
      settings: { adds: 1 },
    });
    expect(state.phase).toBe('FINISHED');
    expect(state.addsLeft).toBeGreaterThanOrEqual(0);
  });
});
