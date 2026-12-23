import { describe, expect, it } from 'vitest';
import { DEFAULT_XEP_SO_CONFIG, parseXepSoSettings, type XepSoConfig } from '../src/index.js';
import { engine, newState } from './fixtures/states.js';

describe('Xếp Số config', () => {
  it('accepts the default', () => {
    expect(engine.parseConfig(DEFAULT_XEP_SO_CONFIG)).toEqual({
      ok: true,
      config: DEFAULT_XEP_SO_CONFIG,
    });
  });

  it.each<[string, unknown]>([
    ['not an object', null],
    ['a suit too short for a run', { maxValue: 2 }],
    ['a fractional suit', { maxValue: 9.5 }],
    ['three of every tile', { copies: 3 }],
    ['too many wilds', { wilds: 5 }],
    ['a tiny rack', { rackSize: 2 }],
    ['racks that leave no pool', { rackSize: 26, wilds: 0 }],
    ['wilds that cost nothing', { wildPenalty: 0 }],
    ['no opening options', { openingPointsOptions: [] }],
    ['an opening beyond a whole suit', { openingPointsOptions: [30, 92] }],
    ['an opening offered twice', { openingPointsOptions: [30, 30] }],
    ['a default opening not on offer', { defaultOpeningPoints: 31 }],
    ['a turn too short', { turnSecondsOptions: [5, 120] }],
    ['turn options not a list', { turnSecondsOptions: 120 }],
    ['a default turn not on offer', { defaultTurnSeconds: 45 }],
  ])('rejects %s', (_, change) => {
    const raw = change === null ? null : { ...DEFAULT_XEP_SO_CONFIG, ...(change as object) };
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('drops fields it does not know', () => {
    const parsed = engine.parseConfig({ ...DEFAULT_XEP_SO_CONFIG, extra: 1 });
    expect(parsed).toEqual({ ok: true, config: DEFAULT_XEP_SO_CONFIG });
  });
});

describe('Xếp Số settings', () => {
  const parse = (raw: unknown) => parseXepSoSettings(raw, DEFAULT_XEP_SO_CONFIG);

  it('fills in what the host left out', () => {
    const defaults = { openingPoints: 30, turnSeconds: 120 };
    expect(parse(undefined)).toEqual({ ok: true, settings: defaults });
    expect(parse({})).toEqual({ ok: true, settings: defaults });
    expect(parse({ turnSeconds: 0 })).toEqual({
      ok: true,
      settings: { ...defaults, turnSeconds: 0 },
    });
  });

  it('refuses what the config does not offer', () => {
    expect(parse({ openingPoints: 31 }).ok).toBe(false);
    expect(parse({ turnSeconds: 7 }).ok).toBe(false);
    expect(parse('fast').ok).toBe(false);
  });
});

describe('setup', () => {
  it('deals every tile once, the same way for the same seed', () => {
    const state = newState({ players: 4 });
    const everywhere = [...state.pool, ...state.playerIds.flatMap((id) => state.racks[id] ?? [])];
    expect(everywhere).toHaveLength(106);
    expect(new Set(everywhere).size).toBe(106);
    expect(state.playerIds.map((id) => state.racks[id]?.length)).toEqual([14, 14, 14, 14]);
    expect(newState({ players: 4 })).toEqual(state);
    expect(newState({ players: 4, seed: 'other' })).not.toEqual(state);
  });

  it('plays by a config other than the default', () => {
    const config: XepSoConfig = {
      ...DEFAULT_XEP_SO_CONFIG,
      maxValue: 8,
      copies: 1,
      wilds: 1,
      rackSize: 5,
      wildPenalty: 12,
    };
    const state = newState({ config, openingPoints: 0, turnSeconds: 0 });
    expect(state.pool).toHaveLength(33 - 10);
    expect(state.rules).toEqual({
      maxValue: 8,
      openingPoints: 0,
      wildPenalty: 12,
      turnMs: null,
    });
  });
});
