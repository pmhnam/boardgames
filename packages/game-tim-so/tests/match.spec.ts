import { describe, expect, it } from 'vitest';
import { runMatch, seats, type ScriptedAction } from '@bgp/game-core/testing';
import { DEFAULT_TIM_SO_CONFIG, type TimSoAction } from '../src/index.js';
import { engine } from './fixtures/states.js';

/** Three players sharing out the sheet of 50: p1 takes every other number. */
function script(): ScriptedAction<TimSoAction>[] {
  const order = ['p1', 'p2', 'p1', 'p3'];
  return Array.from({ length: 50 }, (_, index) => ({
    playerId: order[index % order.length] as string,
    action: { type: 'CLAIM', number: index + 1 },
  }));
}

describe('a whole match', () => {
  const input = {
    seed: 'whole',
    players: seats(3),
    actions: script(),
    config: DEFAULT_TIM_SO_CONFIG,
    settings: { count: 50 },
  };

  it('plays from 1 to 50 without changing any state along the way', { timeout: 20_000 }, () => {
    const state = runMatch(engine, input);
    expect(engine.getGameStatus(state)).toBe('finished');
    expect(state.owners.every((owner) => owner !== null)).toBe(true);
    const result = engine.getResult(state);
    expect(result).toEqual({ winnerPlayerIds: ['p1'], scores: { p1: 25, p2: 13, p3: 12 } });
    const total = Object.values(result?.scores ?? {}).reduce((sum, score) => sum + score, 0);
    expect(total).toBe(50);
  });

  it('is deterministic: the same seed and actions give the same state', { timeout: 20_000 }, () => {
    expect(runMatch(engine, input)).toEqual(runMatch(engine, input));
  });
});
