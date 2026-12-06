import { describe, expect, it } from 'vitest';
import { playBotMatch, runMatch, seats, type ScriptedAction } from '@bgp/game-core/testing';
import { CaroBot, CaroGame, type CaroAction, type CaroState } from '../src/index.js';
import { context } from './fixtures/states.js';

const engine = CaroGame.engine;
const settings = { blockedEndsRule: true };

function initial(
  seed: string,
  overrides: Partial<Parameters<typeof engine.createInitialState>[0]> = {},
) {
  return engine.createInitialState({
    gameId: 'g',
    players: seats(2),
    seed,
    config: engine.defaultConfig,
    settings,
    ...overrides,
  });
}

describe('createInitialState', () => {
  it('sets up an empty 15×15 board with the seed choosing who plays X', () => {
    const state = initial('s');
    expect(state.cells).toHaveLength(225);
    expect(state.cells.every((cell) => cell === null)).toBe(true);
    expect(state.playerIds).toContain(state.startingPlayerId);
    expect(state.turn.activePlayerId).toBe(state.startingPlayerId);
    expect(engine.getResult(state)).toBeNull();
  });

  it('is deterministic for a seed and varies across seeds', () => {
    expect(initial('x')).toEqual(initial('x'));
    const starters = new Set(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => initial(seed).startingPlayerId),
    );
    expect(starters.size).toBe(2);
  });

  it('copies the blocked-ends setting into the state', () => {
    expect(initial('s', { settings: { blockedEndsRule: false } }).blockedEndsRule).toBe(false);
    expect(initial('s').blockedEndsRule).toBe(true);
  });

  it('rejects a wrong player count', () => {
    expect(() => initial('s', { players: seats(3) })).toThrow();
  });
});

describe('config', () => {
  it('accepts its own default and drops unknown fields', () => {
    expect(engine.parseConfig({ ...engine.defaultConfig, extra: 1 })).toEqual({
      ok: true,
      config: engine.defaultConfig,
    });
  });

  it.each([
    null,
    [[]],
    {},
    { boardSize: 8, winLength: 5 },
    { boardSize: 26, winLength: 5 },
    { boardSize: 15.5, winLength: 5 },
    { boardSize: 15, winLength: 3 },
    { boardSize: 15, winLength: 7 },
    { boardSize: '15', winLength: 5 },
  ])('rejects %j', (raw) => {
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('plays a match set up from a non-default config by it', () => {
    const config = { boardSize: 9, winLength: 4 };
    const state = initial('s', { config });
    expect(state.size).toBe(9);
    expect(state.cells).toHaveLength(81);
    const { state: end } = playBotMatch(engine, CaroBot, {
      seed: 'small',
      levels: ['hard', 'hard'],
      config,
      settings: { blockedEndsRule: false },
    });
    expect(end.winningLine === null || end.winningLine.length >= 4).toBe(true);
  });
});

describe('settings', () => {
  it('defaults to the blocked-ends rule on', () => {
    expect(engine.parseSettings(undefined, engine.defaultConfig)).toEqual({
      ok: true,
      settings: { blockedEndsRule: true },
    });
    expect(engine.parseSettings({}, engine.defaultConfig)).toEqual({
      ok: true,
      settings: { blockedEndsRule: true },
    });
  });

  it('takes the host choice and drops unknown fields', () => {
    expect(engine.parseSettings({ blockedEndsRule: false, x: 1 }, engine.defaultConfig)).toEqual({
      ok: true,
      settings: { blockedEndsRule: false },
    });
  });

  it.each([[[]], ['on'], [{ blockedEndsRule: 'yes' }], [{ blockedEndsRule: 1 }]])(
    'rejects %j',
    (raw) => {
      expect(engine.parseSettings(raw, engine.defaultConfig).ok).toBe(false);
    },
  );
});

/** A whole match where each side always plays the first empty cell next to the centre. */
function scriptMatch(seed: string): ScriptedAction<CaroAction>[] {
  const script: ScriptedAction<CaroAction>[] = [];
  let state: CaroState = initial(seed, { config: { boardSize: 9, winLength: 5 } });
  while (engine.getGameStatus(state) === 'playing') {
    const playerId = state.turn.activePlayerId;
    const view = engine.getPublicView(state, { type: 'player', playerId });
    const position = view.legalPositions[(state.turn.number * 7) % view.legalPositions.length];
    if (!position) throw new Error('no legal move');
    const action: CaroAction = { type: 'PLACE_STONE', position };
    script.push({ playerId, action });
    state = engine.applyAction(state, action, context(playerId));
  }
  return script;
}

describe('full matches', { timeout: 30_000 }, () => {
  const seeds = ['alpha', 'beta', 'gamma'];
  const config = { boardSize: 9, winLength: 5 };

  it.each(seeds)('replays identically from seed + actions, without mutating (%s)', (seed) => {
    const actions = scriptMatch(seed);
    const first = runMatch(engine, { seed, players: seats(2), actions, config, settings });
    const second = runMatch(engine, { seed, players: seats(2), actions, config, settings });
    expect(first).toEqual(second);
    expect(engine.getGameStatus(first)).toBe('finished');
  });

  it.each(seeds)('keeps invariants on every step (%s)', (seed) => {
    let state = initial(seed, { config });
    let stones = 0;
    for (const step of scriptMatch(seed)) {
      expect(step.playerId).toBe(state.turn.activePlayerId);
      state = engine.applyAction(state, step.action, context(step.playerId));
      stones += 1;
      expect(state.cells).toHaveLength(81);
      expect(state.cells.filter((cell) => cell !== null)).toHaveLength(stones);
      const counts = state.playerIds.map((id) => state.cells.filter((cell) => cell === id).length);
      expect(Math.abs((counts[0] ?? 0) - (counts[1] ?? 0))).toBeLessThanOrEqual(1);
    }
    expect(state.winnerPlayerIds.length).toBeLessThanOrEqual(1);
  });
});
