import { describe, expect, it } from 'vitest';
import { seats } from '@bgp/game-core/testing';
import { DEFAULT_TIM_SO_CONFIG } from '../src/index.js';
import { engine, newState } from './fixtures/states.js';

function sorted(numbers: readonly number[]): number[] {
  return [...numbers].sort((a, b) => a - b);
}

describe('createInitialState', () => {
  it.each([
    [100, 10],
    [50, 5],
    [30, 6],
    [7, 3],
    [1, 1],
  ])('writes each number from 1 to %i exactly once', (count, columns) => {
    const state = newState({ config: DEFAULT_TIM_SO_CONFIG, count });
    expect(state.columns).toBe(columns);
    expect(sorted(state.cells)).toEqual(Array.from({ length: count }, (_, index) => index + 1));
    expect(state.owners).toEqual(Array.from({ length: count }, () => null));
    expect(state.lastClaim).toBeNull();
  });

  it('scatters the numbers rather than writing them in order', () => {
    const state = newState({ config: DEFAULT_TIM_SO_CONFIG, count: 100 });
    expect(state.cells).not.toEqual(sorted(state.cells));
  });

  it('gives the same sheet for the same seed and another for another', () => {
    const a = newState({ config: DEFAULT_TIM_SO_CONFIG, seed: 'a' });
    expect(newState({ config: DEFAULT_TIM_SO_CONFIG, seed: 'a' })).toEqual(a);
    expect(newState({ config: DEFAULT_TIM_SO_CONFIG, seed: 'b' }).cells).not.toEqual(a.cells);
  });

  it('seats the players in seat order', () => {
    const state = engine.createInitialState({
      gameId: 'g',
      players: [
        { playerId: 'late', seat: 2 },
        { playerId: 'first', seat: 0 },
        { playerId: 'middle', seat: 1 },
      ],
      seed: 'seed',
      config: DEFAULT_TIM_SO_CONFIG,
      settings: { count: 50 },
    });
    expect(state.playerIds).toEqual(['first', 'middle', 'late']);
  });

  it.each([1, 5])('refuses %i players', (count) => {
    expect(() =>
      engine.createInitialState({
        gameId: 'g',
        players: seats(count),
        seed: 'seed',
        config: DEFAULT_TIM_SO_CONFIG,
        settings: { count: 100 },
      }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_PLAYER_COUNT' }));
  });

  it('refuses a sheet the config does not offer', () => {
    expect(() =>
      engine.createInitialState({
        gameId: 'g',
        players: seats(2),
        seed: 'seed',
        config: DEFAULT_TIM_SO_CONFIG,
        settings: { count: 101 },
      }),
    ).toThrowError(expect.objectContaining({ code: 'INVALID_SETTINGS' }));
  });

  it('lays a typed-in count out as near a square as fits, and a board of that count as drawn', () => {
    expect(newState({ config: DEFAULT_TIM_SO_CONFIG, count: 99 }).columns).toBe(10);
    expect(newState({ config: DEFAULT_TIM_SO_CONFIG, count: 26 }).columns).toBe(6);
    expect(newState({ config: DEFAULT_TIM_SO_CONFIG, count: 50 }).columns).toBe(5);
  });

  it('starts with everyone to move', () => {
    const state = newState({ players: 3 });
    expect(engine.getGameStatus(state)).toBe('playing');
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p1', 'p2', 'p3']);
    expect(engine.getResult(state)).toBeNull();
  });
});
