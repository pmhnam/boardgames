import { describe, expect, it } from 'vitest';
import { runMatch, seats } from '@bgp/game-core/testing';
import { CapSoGame, type CapSoAction } from '../src/index.js';
import { findPairs } from '../src/rules/pairs.rules.js';

const engine = CapSoGame.engine;
const input = (seed: string, players = 2) => ({
  gameId: 'g',
  players: seats(players),
  seed,
  config: engine.defaultConfig,
  settings: { adds: 5 },
});

describe('createInitialState', () => {
  it('deals the configured count of digits 1 to 9, nothing scored', () => {
    const state = engine.createInitialState(input('a', 4));
    expect(state.cells).toHaveLength(27);
    expect(state.cells.every((cell) => Number.isInteger(cell) && cell! >= 1 && cell! <= 9)).toBe(
      true,
    );
    expect(state.playerIds).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(state.scores).toEqual({ p1: 0, p2: 0, p3: 0, p4: 0 });
    expect(state.playerIds).toContain(state.activePlayerId);
    expect(state.addsLeft).toBe(5);
  });

  it('is deterministic for a seed and varies between seeds', () => {
    expect(engine.createInitialState(input('x'))).toEqual(engine.createInitialState(input('x')));
    const boards = new Set(
      ['a', 'b', 'c', 'd'].map((seed) =>
        JSON.stringify(engine.createInitialState(input(seed)).cells),
      ),
    );
    expect(boards.size).toBeGreaterThan(1);
  });

  it('refuses one player or five', () => {
    expect(() => engine.createInitialState(input('a', 1))).toThrow();
    expect(() => engine.createInitialState(input('a', 5))).toThrow();
  });
});

describe('a scripted match', () => {
  /** Always takes the first pair on the board, adding when there is none. */
  function script(seed: string) {
    const actions: { playerId: string; action: CapSoAction }[] = [];
    let state = engine.createInitialState(input(seed));
    while (state.phase === 'PLAYING') {
      const first = findPairs(state.cells, state.columns)[0];
      const action: CapSoAction = first ? { type: 'TAKE_PAIR', ...first } : { type: 'ADD_NUMBERS' };
      actions.push({ playerId: state.activePlayerId, action });
      state = engine.applyAction(state, action, {
        actorPlayerId: state.activePlayerId,
        requestId: 'r',
        now: '2000-01-01T00:00:00.000Z',
      });
    }
    return actions;
  }

  it('replays to the same frozen final state, with pairs adding up', () => {
    const actions = script('replay');
    const run = () =>
      runMatch(engine, { seed: 'replay', players: seats(2), actions, settings: { adds: 5 } });
    const end = run();
    expect(end).toEqual(run());
    expect(end.phase).toBe('FINISHED');
    const pairsTaken = actions.filter((step) => step.action.type === 'TAKE_PAIR').length;
    expect(end.scores.p1! + end.scores.p2!).toBe(pairsTaken);
    expect(end.cells.filter((cell) => cell === null)).toHaveLength(pairsTaken * 2);
  });
});
