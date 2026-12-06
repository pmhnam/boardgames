import { BOT_LEVELS, type BotLevel, type SeededRandom } from '@bgp/game-core';
import { playBotMatch, seats } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { CapSoBot, CapSoGame } from '../src/index.js';

const engine = CapSoGame.engine;

/** Always the first option, and a coin that lands under one half. */
const fixedRandom: SeededRandom = {
  next: () => 0.3,
  int: () => 0,
  pick: <T>(items: readonly T[]) => items[0] as T,
  shuffle: <T>(items: readonly T[]) => [...items],
};

describe('Cặp Số bot', () => {
  it.each(BOT_LEVELS)(
    '%s only plays legal moves and always finishes the match',
    (level) => {
      for (const seed of ['b1', 'b2', 'b3']) {
        const { state } = playBotMatch(engine, CapSoBot, { seed, levels: [level, level, level] });
        expect(state.phase).toBe('FINISHED');
      }
    },
    20_000,
  );

  it('decides the same way from the same view and random seed', () => {
    const state = engine.createInitialState({
      gameId: 'g',
      players: seats(2),
      seed: 'det',
      config: engine.defaultConfig,
      settings: { adds: 5 },
    });
    const view = engine.getPublicView(state, { type: 'player', playerId: state.activePlayerId });
    for (const level of BOT_LEVELS) {
      const choose = () =>
        CapSoBot.chooseAction({
          view,
          playerId: state.activePlayerId,
          level,
          random: fixedRandom,
        });
      expect(choose()).toEqual(choose());
    }
  });

  it('adds numbers when nothing pairs', () => {
    const view = {
      ...engine.getPublicView(
        engine.createInitialState({
          gameId: 'g',
          players: seats(2),
          seed: 'x',
          config: engine.defaultConfig,
          settings: { adds: 5 },
        }),
        { type: 'spectator' },
      ),
      cells: [1, 2, 3, 4],
      columns: 9,
    };
    for (const level of BOT_LEVELS) {
      expect(
        CapSoBot.chooseAction({
          view,
          playerId: 'p1',
          level,
          random: fixedRandom,
        }),
      ).toEqual({ type: 'ADD_NUMBERS' });
    }
  });

  it('hard takes more pairs than easy', () => {
    let hard = 0;
    let easy = 0;
    for (const seed of ['h1', 'h2', 'h3', 'h4']) {
      for (const levels of [
        ['hard', 'easy'],
        ['easy', 'hard'],
      ] as BotLevel[][]) {
        const { state } = playBotMatch(engine, CapSoBot, { seed, levels });
        const hardId = levels[0] === 'hard' ? 'p1' : 'p2';
        const easyId = hardId === 'p1' ? 'p2' : 'p1';
        hard += state.scores[hardId] ?? 0;
        easy += state.scores[easyId] ?? 0;
      }
    }
    expect(hard).toBeGreaterThan(easy);
  }, 20_000);
});
