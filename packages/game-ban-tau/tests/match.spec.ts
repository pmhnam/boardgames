import { createSeededRandom } from '@bgp/game-core';
import { playBotMatch, seats } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { BanTauBot, BanTauGame, checkFleet, randomFleet } from '../src/index.js';
import { FLEET, P1, P2 } from './fixtures/states.js';

const engine = BanTauGame.engine;

function initial(
  seed: string,
  overrides: Partial<Parameters<typeof engine.createInitialState>[0]> = {},
) {
  return engine.createInitialState({
    gameId: 'g',
    players: seats(2),
    seed,
    config: engine.defaultConfig,
    settings: { hitShootsAgain: true },
    ...overrides,
  });
}

describe('setup', () => {
  it('starts with both fleets to hide and no shots', () => {
    const state = initial('s');
    expect(state.phase).toBe('PLACING');
    expect(state.playerIds).toEqual([P1, P2]);
    expect(state.fleets).toEqual([null, null]);
    expect(state.shots).toEqual([[], []]);
    expect(state.fleet).toEqual(FLEET);
    expect(state.turn).toEqual({ number: 1, activePlayerId: state.startingPlayerId });
    expect(engine.getGameStatus(state)).toBe('playing');
  });

  it('is deterministic for a seed and lets the seed choose who fires first', () => {
    expect(initial('x')).toEqual(initial('x'));
    const starters = new Set(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => initial(seed).startingPlayerId),
    );
    expect(starters.size).toBe(2);
  });

  it('copies the setting and the config into the state', () => {
    expect(initial('s', { settings: { hitShootsAgain: false } }).hitShootsAgain).toBe(false);
    const config = { boardSize: 7, fleet: [3, 2] };
    const state = initial('s', { config });
    expect(state.boardSize).toBe(7);
    expect(state.fleet).toEqual([3, 2]);
    expect(state.fleet).not.toBe(config.fleet);
  });

  it('rejects a wrong player count', () => {
    expect(() => initial('s', { players: seats(3) })).toThrow();
    expect(() => initial('s', { players: seats(1) })).toThrow();
  });
});

describe('parseAction', () => {
  it('copies only the fields it knows', () => {
    expect(engine.parseAction({ type: 'FIRE', row: 1, col: 2, extra: 1 })).toEqual({
      ok: true,
      action: { type: 'FIRE', row: 1, col: 2 },
    });
    expect(
      engine.parseAction({
        type: 'PLACE_FLEET',
        ships: [{ row: 0, col: 1, orientation: 'V', x: 1 }],
      }),
    ).toEqual({
      ok: true,
      action: { type: 'PLACE_FLEET', ships: [{ row: 0, col: 1, orientation: 'V' }] },
    });
  });

  it.each([
    null,
    { type: 'NUKE' },
    { type: 'FIRE', row: 1 },
    { type: 'FIRE', row: 1.5, col: 0 },
    { type: 'PLACE_FLEET' },
    { type: 'PLACE_FLEET', ships: [{ row: 0, col: 0, orientation: 'D' }] },
    {
      type: 'PLACE_FLEET',
      ships: Array.from({ length: 21 }, () => ({ row: 0, col: 0, orientation: 'H' })),
    },
  ])('rejects %j', (raw) => {
    expect(engine.parseAction(raw).ok).toBe(false);
  });
});

describe('randomFleet', () => {
  it('always lays a legal fleet', () => {
    for (let seed = 0; seed < 200; seed++) {
      const random = createSeededRandom(`fleet-${seed}`);
      expect(checkFleet(randomFleet(FLEET, 10, random), FLEET, 10)).toEqual({ ok: true });
    }
  });

  it('still lays a fleet that only fits packed tight', () => {
    const tight = [6, 6, 6, 6, 6, 6];
    const placements = randomFleet(tight, 6, createSeededRandom('t'));
    expect(checkFleet(placements, tight, 6)).toEqual({ ok: true });
  });

  it('is deterministic for a source', () => {
    expect(randomFleet(FLEET, 10, createSeededRandom('a'))).toEqual(
      randomFleet(FLEET, 10, createSeededRandom('a')),
    );
  });
});

describe('whole matches', { timeout: 30_000 }, () => {
  it('end with one winner who sank every ship, and replay the same from a seed', () => {
    for (const seed of ['m1', 'm2', 'm3']) {
      const { state } = playBotMatch(engine, BanTauBot, { seed, levels: ['easy', 'normal'] });
      const again = playBotMatch(engine, BanTauBot, { seed, levels: ['easy', 'normal'] }).state;
      expect(again).toEqual(state);

      expect(state.phase).toBe('FINISHED');
      expect(state.winnerPlayerIds).toHaveLength(1);
      const result = engine.getResult(state);
      const winner = state.winnerPlayerIds[0] as string;
      expect(result?.scores?.[winner]).toBe(FLEET.reduce((sum, length) => sum + length, 0));
      // Nobody fired twice at a square, and nobody fired more than the board holds.
      for (const shots of state.shots) {
        expect(new Set(shots.map((shot) => `${shot.row},${shot.col}`)).size).toBe(shots.length);
        expect(shots.length).toBeLessThanOrEqual(100);
      }
    }
  });
});
