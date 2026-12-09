import { runMatch, seats } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { DEFAULT_NOI_TU_CONFIG, parseNoiTuSettings, type NoiTuConfig } from '../src/index.js';
import { engine, START, at } from './fixtures/states.js';

const valid = (overrides: Partial<Record<keyof NoiTuConfig, unknown>>) =>
  engine.parseConfig({ ...DEFAULT_NOI_TU_CONFIG, ...overrides });

describe('Nối Từ config', () => {
  it('accepts the default', () => {
    expect(engine.parseConfig(DEFAULT_NOI_TU_CONFIG)).toEqual({
      ok: true,
      config: DEFAULT_NOI_TU_CONFIG,
    });
  });

  it.each([
    ['not an object', null],
    ['no options', { ...DEFAULT_NOI_TU_CONFIG, turnSecondsOptions: [] }],
    ['an option too short', { ...DEFAULT_NOI_TU_CONFIG, turnSecondsOptions: [1, 20] }],
    ['a fractional option', { ...DEFAULT_NOI_TU_CONFIG, turnSecondsOptions: [10.5, 20] }],
    ['a repeated option', { ...DEFAULT_NOI_TU_CONFIG, turnSecondsOptions: [20, 20] }],
    ['a default not on offer', { ...DEFAULT_NOI_TU_CONFIG, defaultTurnSeconds: 25 }],
    ['a vote too long', { ...DEFAULT_NOI_TU_CONFIG, voteSeconds: 10_000 }],
    ['added words not a list', { ...DEFAULT_NOI_TU_CONFIG, addedWords: 'mèo con' }],
    ['an added word of one syllable', { ...DEFAULT_NOI_TU_CONFIG, addedWords: ['mèo'] }],
    ['a removed word of three', { ...DEFAULT_NOI_TU_CONFIG, removedWords: ['a b c'] }],
    [
      'a word both added and removed',
      { ...DEFAULT_NOI_TU_CONFIG, addedWords: ['mèo con'], removedWords: ['Mèo Con'] },
    ],
  ])('rejects %s', (_, raw) => {
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('stores word lists normalized, sorted and once each', () => {
    const parsed = valid({ addedWords: ['Mèo Con', 'mèo con', 'con hoà'] });
    expect(parsed).toMatchObject({ ok: true, config: { addedWords: ['con hòa', 'mèo con'] } });
  });

  it('gives defaults for missing settings and refuses a turn length not on offer', () => {
    expect(parseNoiTuSettings(undefined, DEFAULT_NOI_TU_CONFIG)).toEqual({
      ok: true,
      settings: { turnSeconds: 20 },
    });
    expect(parseNoiTuSettings({ turnSeconds: 45 }, DEFAULT_NOI_TU_CONFIG)).toEqual({
      ok: true,
      settings: { turnSeconds: 45 },
    });
    expect(parseNoiTuSettings({ turnSeconds: 7 }, DEFAULT_NOI_TU_CONFIG).ok).toBe(false);
  });

  it('plays a match by a non-default config', () => {
    const config: NoiTuConfig = {
      turnSecondsOptions: [5],
      defaultTurnSeconds: 5,
      voteSeconds: 4,
      addedWords: ['zzz zzz'],
      removedWords: [],
    };
    const state = runMatch(engine, {
      seed: 'cfg',
      players: seats(2),
      config,
      settings: { turnSeconds: 5 },
      now: START,
      actions: [],
    });
    expect(state.turnDeadline).toBe(at(5));
    expect(state.rules).toEqual({
      turnMs: 5000,
      voteMs: 4000,
      addedWords: ['zzz zzz'],
      removedWords: [],
    });
  });
});
