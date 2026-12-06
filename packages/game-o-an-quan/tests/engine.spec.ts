import { createSeededRandom, GameRuleError } from '@bgp/game-core';
import { deepFreeze, playBotMatch, runMatch, seats } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import {
  OAnQuanBot,
  OAnQuanGame,
  OAnQuanRuleCodes,
  type OAnQuanAction,
  type OAnQuanState,
} from '../src/index.js';
import { context, P1, P2, stateFrom } from './fixtures/states.js';

const engine = OAnQuanGame.engine;
const settings = { quanNonRule: true };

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

function sowFrom(pit: number, direction: 'cw' | 'ccw' = 'ccw'): OAnQuanAction {
  return { type: 'SOW', pit, direction };
}

function ruleCode(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof GameRuleError) return error.code;
    throw error;
  }
  return undefined;
}

/** Everything on the table and in the players' piles, in points. */
function totalPoints(state: OAnQuanState): number {
  const onBoard =
    state.pits.reduce((sum, dan) => sum + dan, 0) +
    state.quan.filter(Boolean).length * state.quanValue;
  const view = engine.getPublicView(state, { type: 'spectator' });
  return onBoard + view.scores.reduce((sum, score) => sum + score, 0);
}

describe('createInitialState', () => {
  it('fills every square with five dân and puts a quan at each end', () => {
    const state = initial('s');
    expect(state.pits).toEqual([0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5]);
    expect(state.quan).toEqual([true, true]);
    expect(state.capturedDan).toEqual([0, 0]);
    expect(state.playerIds).toEqual([P1, P2]);
    expect(state.turn).toEqual({ number: 1, activePlayerId: state.startingPlayerId });
    expect(engine.getGameStatus(state)).toBe('playing');
    expect(engine.getResult(state)).toBeNull();
    expect(totalPoints(state)).toBe(70);
  });

  it('is deterministic for a seed and lets the seed choose who starts', () => {
    expect(initial('x')).toEqual(initial('x'));
    const starters = new Set(
      ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map((seed) => initial(seed).startingPlayerId),
    );
    expect(starters.size).toBe(2);
  });

  it('copies the quan non setting into the state', () => {
    expect(initial('s').quanNonRule).toBe(true);
    expect(initial('s', { settings: { quanNonRule: false } }).quanNonRule).toBe(false);
  });

  it('rejects a wrong player count', () => {
    expect(() => initial('s', { players: seats(3) })).toThrow();
    expect(() => initial('s', { players: seats(1) })).toThrow();
  });
});

describe('config and settings', () => {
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
    { ...engine.defaultConfig, cellsPerSide: 2 },
    { ...engine.defaultConfig, cellsPerSide: 10 },
    { ...engine.defaultConfig, danPerCell: 0 },
    { ...engine.defaultConfig, danPerCell: 2.5 },
    { ...engine.defaultConfig, quanValue: 0 },
    { ...engine.defaultConfig, quanNonMinDan: '5' },
    { ...engine.defaultConfig, maxTurns: 19 },
    { ...engine.defaultConfig, maxTurns: undefined },
  ])('rejects the config %j', (raw) => {
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('plays a match set up from a non-default config by it', { timeout: 30_000 }, () => {
    const config = { cellsPerSide: 3, danPerCell: 4, quanValue: 5, quanNonMinDan: 2, maxTurns: 40 };
    const state = initial('s', { config });
    expect(state.pits).toEqual([0, 4, 4, 4, 0, 4, 4, 4]);
    expect(state).toMatchObject({ quanValue: 5, quanNonMinDan: 2, maxTurns: 40 });

    const { state: end } = playBotMatch(engine, OAnQuanBot, {
      seed: 'small',
      levels: ['normal', 'normal'],
      config,
    });
    expect(engine.getGameStatus(end)).toBe('finished');
    expect(end.turn.number).toBeLessThanOrEqual(40);
    expect(totalPoints(end)).toBe(3 * 4 * 2 + 2 * 5);
  });

  it('gives the default settings to a room created without any', () => {
    expect(engine.parseSettings(undefined)).toEqual({ ok: true, settings: { quanNonRule: true } });
    expect(engine.parseSettings({})).toEqual({ ok: true, settings: { quanNonRule: true } });
    expect(engine.parseSettings({ quanNonRule: false, extra: 1 })).toEqual({
      ok: true,
      settings: { quanNonRule: false },
    });
  });

  it.each(['yes', 3, [], { quanNonRule: 'no' }])('rejects the settings %j', (raw) => {
    expect(engine.parseSettings(raw).ok).toBe(false);
  });
});

describe('parseAction', () => {
  it('copies only the fields it knows', () => {
    expect(engine.parseAction({ type: 'SOW', pit: 3, direction: 'cw', cheat: true })).toEqual({
      ok: true,
      action: { type: 'SOW', pit: 3, direction: 'cw' },
    });
  });

  it.each([
    null,
    'SOW',
    {},
    { type: 'EAT', pit: 3, direction: 'cw' },
    { type: 'SOW', pit: '3', direction: 'cw' },
    { type: 'SOW', pit: 3.5, direction: 'cw' },
    { type: 'SOW', pit: 3 },
    { type: 'SOW', pit: 3, direction: 'left' },
  ])('rejects %j', (raw) => {
    expect(engine.parseAction(raw).ok).toBe(false);
  });
});

describe('playing a turn', () => {
  it('refuses a move out of turn, on a finished match, or from a bad square', () => {
    const state = stateFrom([0, 2, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0]);
    expect(engine.validateAction(state, sowFrom(7), context(P2))).toMatchObject({
      valid: false,
      code: OAnQuanRuleCodes.NotYourTurn,
    });
    expect(ruleCode(() => engine.applyAction(state, sowFrom(7), context(P2)))).toBe(
      OAnQuanRuleCodes.NotYourTurn,
    );
    expect(ruleCode(() => engine.applyAction(state, sowFrom(7), context(P1)))).toBe(
      OAnQuanRuleCodes.NotYourPit,
    );
    expect(ruleCode(() => engine.applyAction(state, sowFrom(2), context(P1)))).toBe(
      OAnQuanRuleCodes.EmptyPit,
    );
    expect(ruleCode(() => engine.applyAction(state, sowFrom(40), context(P1)))).toBe(
      OAnQuanRuleCodes.InvalidPit,
    );
    const over = stateFrom([0, 2, 0, 0, 0, 0, 0, 3, 0, 0, 0, 0], { phase: 'FINISHED' });
    expect(ruleCode(() => engine.applyAction(over, sowFrom(1), context(P1)))).toBe(
      OAnQuanRuleCodes.GameNotPlaying,
    );
  });

  it('banks the capture, records the move and passes the turn', () => {
    const state = stateFrom([0, 2, 0, 0, 0, 3, 0, 1, 0, 0, 0, 0]);
    const next = engine.applyAction(state, sowFrom(1), context(P1));
    expect(next.pits).toEqual([0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0]);
    expect(next.capturedDan).toEqual([3, 0]);
    expect(next.turn).toEqual({ number: 2, activePlayerId: P2 });
    expect(engine.getCurrentPlayerIds(next)).toEqual([P2]);
    expect(next.lastMove).toMatchObject({
      playerId: P1,
      pit: 1,
      direction: 'ccw',
      before: { pits: state.pits, quan: [true, true] },
      capturedDan: 3,
      capturedQuan: 0,
      scatter: null,
    });
    expect(next.lastMove?.steps.map((step) => step.type)).toEqual([
      'PICKUP',
      'SOW',
      'SOW',
      'CAPTURE',
    ]);
    expect(totalPoints(next)).toBe(totalPoints(state));
  });

  it('refills the next player’s empty side from their captures', () => {
    const state = stateFrom([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], { capturedDan: [0, 7] });
    const next = engine.applyAction(state, sowFrom(1), context(P1));
    expect(next.pits).toEqual([0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1]);
    expect(next.capturedDan).toEqual([0, 2]);
    expect(next.borrowed).toEqual([0, 0]);
    expect(next.lastMove?.scatter).toEqual({ playerId: P2, paid: 5, borrowed: 0 });
    expect(next.turn.activePlayerId).toBe(P2);
    expect(totalPoints(next)).toBe(totalPoints(state));
  });

  it('lends the next player what their captures do not cover', () => {
    const state = stateFrom([0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], { capturedDan: [0, 2] });
    const next = engine.applyAction(state, sowFrom(1), context(P1));
    expect(next.capturedDan).toEqual([0, 0]);
    expect(next.borrowed).toEqual([0, 3]);
    expect(next.lastMove?.scatter).toEqual({ playerId: P2, paid: 2, borrowed: 3 });
    expect(engine.getPublicView(next, { type: 'spectator' }).scores).toEqual([0, -3]);
    expect(totalPoints(next)).toBe(totalPoints(state));
  });
});

describe('the end of the match', () => {
  it('comes when both quan pits are empty, each side keeping its own dân', () => {
    const state = stateFrom([0, 0, 0, 1, 0, 0, 2, 0, 3, 0, 0, 0], { quan: [false, false] });
    const end = engine.applyAction(state, sowFrom(3), context(P1));
    expect(end.phase).toBe('FINISHED');
    expect(end.endReason).toBe('QUAN_GONE');
    expect(end.pits.every((dan) => dan === 0)).toBe(true);
    expect(end.capturedDan).toEqual([6, 0]);
    expect(end.winnerPlayerIds).toEqual([P1]);
    expect(engine.getGameStatus(end)).toBe('finished');
    expect(engine.getCurrentPlayerIds(end)).toEqual([]);
    expect(engine.getResult(end)).toEqual({ winnerPlayerIds: [P1], scores: { p1: 6, p2: 0 } });
  });

  it('is a draw when the scores are level', () => {
    const state = stateFrom([0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 3], { quan: [false, false] });
    const end = engine.applyAction(state, sowFrom(3), context(P1));
    expect(end.capturedDan).toEqual([3, 3]);
    expect(end.winnerPlayerIds).toEqual([]);
    expect(engine.getResult(end)).toEqual({ winnerPlayerIds: [], scores: { p1: 3, p2: 3 } });
  });

  it('counts quan and debts when naming the winner', () => {
    const state = stateFrom([0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 3], {
      quan: [false, false],
      capturedQuan: [0, 1],
      capturedDan: [14, 0],
      borrowed: [5, 0],
    });
    const end = engine.applyAction(state, sowFrom(3), context(P1));
    // P1: 14 + 2 taken + 1 left on its side - 5 borrowed = 12. P2: one quan + 3 left = 13.
    expect(engine.getResult(end)).toEqual({ winnerPlayerIds: [P2], scores: { p1: 12, p2: 13 } });
  });

  it('comes at the turn limit, with the quan pits left as they are', () => {
    const state = stateFrom([4, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], {
      turn: { number: 300, activePlayerId: P1 },
    });
    const end = engine.applyAction(state, sowFrom(1), context(P1));
    expect(end.phase).toBe('FINISHED');
    expect(end.endReason).toBe('TURN_LIMIT');
    expect(end.pits).toEqual([4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(end.quan).toEqual([true, true]);
    expect(end.capturedDan).toEqual([2, 1]);
    expect(end.winnerPlayerIds).toEqual([P1]);
    expect(totalPoints(end)).toBe(totalPoints(state));
  });

  it('does not come one turn before the limit', () => {
    const state = stateFrom([4, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], {
      turn: { number: 299, activePlayerId: P1 },
    });
    expect(engine.applyAction(state, sowFrom(1), context(P1)).phase).toBe('PLAYING');
  });
});

describe('the view', () => {
  const state = stateFrom([0, 2, 0, 0, 0, 3, 0, 1, 0, 0, 0, 0], { capturedDan: [4, 1] });

  it('lists the moves of the player to move, and of nobody else', () => {
    expect(engine.getPublicView(state, { type: 'player', playerId: P1 }).legalMoves).toEqual([
      { pit: 1, direction: 'ccw' },
      { pit: 1, direction: 'cw' },
      { pit: 5, direction: 'ccw' },
      { pit: 5, direction: 'cw' },
    ]);
    expect(engine.getPublicView(state, { type: 'player', playerId: P2 }).legalMoves).toEqual([]);
    expect(engine.getPublicView(state, { type: 'spectator' }).legalMoves).toEqual([]);
    const over = stateFrom(state.pits, { phase: 'FINISHED' });
    expect(engine.getPublicView(over, { type: 'player', playerId: P1 }).legalMoves).toEqual([]);
  });

  it('carries the scores and shares nothing with the state', () => {
    const played = engine.applyAction(state, sowFrom(1), context(P1));
    const view = engine.getPublicView(played, { type: 'player', playerId: P2 });
    expect(view.scores).toEqual([7, 1]);
    expect(view.pits).toEqual(played.pits);
    expect(view.pits).not.toBe(played.pits);
    expect(view.quan).not.toBe(played.quan);
    expect(view.lastMove).toEqual(played.lastMove);
    expect(view.lastMove).not.toBe(played.lastMove);
    expect(view.lastMove?.steps).not.toBe(played.lastMove?.steps);
    expect(view.lastMove?.before.pits).not.toBe(played.lastMove?.before.pits);
    expect(Object.keys(view).sort()).toEqual(
      [
        'borrowed',
        'capturedDan',
        'capturedQuan',
        'cellsPerSide',
        'endReason',
        'id',
        'lastMove',
        'legalMoves',
        'maxTurns',
        'phase',
        'pits',
        'playerIds',
        'quan',
        'quanNonMinDan',
        'quanNonRule',
        'quanValue',
        'scores',
        'startingPlayerId',
        'turn',
        'winnerPlayerIds',
      ].sort(),
    );
  });
});

describe('full matches', { timeout: 30_000 }, () => {
  /** Plays random legal moves to the end, checking what must always hold on the way. */
  function playRandomly(seed: string, quanNonRule: boolean): { end: OAnQuanState; turns: number } {
    const random = createSeededRandom(seed);
    let state = deepFreeze(initial(seed, { settings: { quanNonRule } }));
    const total = totalPoints(state);
    let turns = 0;
    while (engine.getGameStatus(state) === 'playing') {
      const [playerId] = engine.getCurrentPlayerIds(state);
      if (playerId === undefined) throw new Error('Nobody to move');
      const { legalMoves } = engine.getPublicView(state, { type: 'player', playerId });
      expect(legalMoves.length).toBeGreaterThan(0);
      const move = random.pick(legalMoves);
      const next = deepFreeze(
        engine.applyAction(state, { type: 'SOW', ...move }, context(playerId)),
      );
      turns += 1;
      expect(totalPoints(next)).toBe(total);
      expect(next.pits.every((dan) => Number.isInteger(dan) && dan >= 0)).toBe(true);
      if (next.phase === 'PLAYING') {
        expect(next.turn.number).toBe(state.turn.number + 1);
        expect(next.turn.activePlayerId).not.toBe(playerId);
      }
      state = next;
    }
    return { end: state, turns };
  }

  it.each([true, false])('keep every stone accounted for (quan non %s)', (quanNonRule) => {
    for (const seed of ['a', 'b', 'c', 'd', 'e', 'f']) {
      const { end, turns } = playRandomly(seed, quanNonRule);
      expect(turns).toBeLessThanOrEqual(end.maxTurns);
      expect(end.endReason).not.toBeNull();
      const result = engine.getResult(end);
      expect(Object.values(result?.scores ?? {}).every(Number.isFinite)).toBe(true);
      expect(result?.winnerPlayerIds.length).toBeLessThanOrEqual(1);
    }
  });

  it('are the same for the same seed and actions', () => {
    const script = (seed: string) => {
      const random = createSeededRandom(`${seed}:script`);
      let state = initial(seed);
      const actions: { playerId: string; action: OAnQuanAction }[] = [];
      while (engine.getGameStatus(state) === 'playing') {
        const playerId = state.turn.activePlayerId;
        const { legalMoves } = engine.getPublicView(state, { type: 'player', playerId });
        const action: OAnQuanAction = { type: 'SOW', ...random.pick(legalMoves) };
        actions.push({ playerId, action });
        state = engine.applyAction(state, action, context(playerId));
      }
      return actions;
    };
    for (const seed of ['one', 'two', 'three']) {
      const actions = script(seed);
      const run = () => runMatch(engine, { seed, players: seats(2), actions });
      const end = run();
      expect(engine.getGameStatus(end)).toBe('finished');
      expect(run()).toEqual(end);
    }
  });
});
