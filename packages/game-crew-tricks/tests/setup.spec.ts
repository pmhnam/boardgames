import { describe, expect, it } from 'vitest';
import { seats } from '@bgp/game-core/testing';
import { CrewTricksRuleCodes } from '../src/domain/errors.js';
import { engine, gameConfig, newGame } from './fixtures/states.js';

describe('setup', () => {
  it.each([2, 3, 4, 5])('deals the whole deck once to %i players', (count) => {
    const state = newGame(count);
    const dealt = state.seatOrder.flatMap((playerId) => state.players[playerId]?.hand ?? []);
    expect(dealt).toHaveLength(40);
    expect(new Set(dealt).size).toBe(40);
    expect(Object.keys(state.cards)).toHaveLength(40);
  });

  it('lasts as many tricks as the smallest hand', () => {
    expect(newGame(4).setup.trickCount).toBe(10);
    // 40 cards between 3 players leaves the first seat a card it never plays.
    const three = newGame(3);
    expect(three.seatOrder.map((id) => three.players[id]?.hand.length)).toEqual([14, 13, 13]);
    expect(three.setup.trickCount).toBe(13);
  });

  it('makes the holder of the highest trump captain, first to draft and to lead', () => {
    for (const seed of ['a', 'b', 'c', 'd']) {
      const state = newGame(4, seed);
      const hand = state.players[state.captainId]?.hand ?? [];
      expect(hand.map((cardId) => state.cards[cardId])).toContainEqual({ suit: 'star', rank: 4 });
      expect(state.draft?.playerId).toBe(state.captainId);
      expect(state.trick.leaderId).toBe(state.captainId);
      expect(engine.getCurrentPlayerIds(state)).toEqual([state.captainId]);
    }
  });

  it('draws tasks worth up to the mission, never more and never none', () => {
    for (const mission of gameConfig.missions) {
      for (const seed of ['a', 'b', 'c']) {
        const state = newGame(4, seed, mission.id);
        const total = state.setup.tasks.reduce((sum, task) => sum + task.difficulty, 0);
        expect(total).toBeGreaterThan(0);
        expect(total).toBeLessThanOrEqual(mission.difficulty);
        expect(state.draft?.pool).toEqual(state.setup.tasks.map((task) => task.id));
        expect(new Set(state.draft?.pool).size).toBe(state.setup.tasks.length);
      }
    }
  });

  it('starts in the draft with nobody holding a task or a signal', () => {
    const state = newGame(3);
    expect(state.phase).toBe('DRAFT');
    expect(engine.getGameStatus(state)).toBe('playing');
    expect(engine.getResult(state)).toBeNull();
    for (const playerId of state.seatOrder) {
      expect(state.players[playerId]).toMatchObject({ taskIds: [], signal: null });
    }
  });

  it('is decided by the seed alone', () => {
    expect(newGame(4, 'same')).toEqual(newGame(4, 'same'));
    expect(newGame(4, 'same').players).not.toEqual(newGame(4, 'other').players);
  });

  it('seats players by seat number, whatever order they arrive in', () => {
    const settings = engine.parseSettings(undefined, gameConfig);
    if (!settings.ok) throw new Error(settings.message);
    const state = engine.createInitialState({
      gameId: 'g',
      players: [...seats(3)].reverse(),
      seed: 'seed',
      config: gameConfig,
      settings: settings.settings,
    });
    expect(state.seatOrder).toEqual(['p1', 'p2', 'p3']);
  });

  it.each([1, 6])('refuses a table of %i', (count) => {
    expect(() => newGame(count)).toThrowError(
      expect.objectContaining({ code: CrewTricksRuleCodes.InvalidPlayerCount }),
    );
  });
});

describe('settings', () => {
  it('default to the first mission', () => {
    for (const raw of [undefined, null, {}]) {
      expect(engine.parseSettings(raw, gameConfig)).toEqual({
        ok: true,
        settings: { missionId: 'm01' },
      });
    }
  });

  it('accept a mission of the config and drop anything else sent', () => {
    expect(engine.parseSettings({ missionId: 'm05', extra: 1 }, gameConfig)).toEqual({
      ok: true,
      settings: { missionId: 'm05' },
    });
  });

  it('refuse a mission the config does not have, and anything that is not an object', () => {
    for (const raw of [{ missionId: 'nope' }, { missionId: 3 }, 'm01', []]) {
      expect(engine.parseSettings(raw, gameConfig)).toMatchObject({ ok: false });
    }
  });
});
