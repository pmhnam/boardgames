import { BOT_LEVELS, createSeededRandom, type BotLevel } from '@bgp/game-core';
import { playBotMatch } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { CaroBot, CaroGame } from '../src/index.js';
import { P1, P2, boardWithRow, context, stateFromBoard } from './fixtures/states.js';

const engine = CaroGame.engine;
const seeds = Array.from({ length: 6 }, (_, index) => `seed-${index}`);

/** How often `level` wins against `opponent`, playing each seed from both seats. */
function winRate(level: BotLevel, opponent: BotLevel): number {
  let wins = 0;
  let games = 0;
  for (const seed of seeds) {
    for (const levels of [
      [level, opponent],
      [opponent, level],
    ] as BotLevel[][]) {
      const { state } = playBotMatch(engine, CaroBot, { seed, levels });
      const me = levels[0] === level ? 'p1' : 'p2';
      games += 1;
      if (state.winnerPlayerIds[0] === me) wins += 1;
    }
  }
  return wins / games;
}

function choose(state: ReturnType<typeof stateFromBoard>, playerId: string, level: BotLevel) {
  const view = engine.getPublicView(state, { type: 'player', playerId });
  return CaroBot.chooseAction({ view, playerId, level, random: createSeededRandom('r') });
}

describe('Caro bot', { timeout: 30_000 }, () => {
  it.each(BOT_LEVELS)('%s only plays legal moves and finishes the game', (level) => {
    for (const seed of seeds.slice(0, 2)) {
      const { state } = playBotMatch(engine, CaroBot, { seed, levels: [level, level] });
      expect(engine.getGameStatus(state)).toBe('finished');
    }
  });

  it('opens in the centre and is deterministic for the same view and seed', () => {
    const state = stateFromBoard(boardWithRow(''));
    for (const level of BOT_LEVELS) {
      expect(choose(state, P1, level)).toEqual({
        type: 'PLACE_STONE',
        position: { row: 4, col: 4 },
      });
      expect(choose(state, P1, level)).toEqual(choose(state, P1, level));
    }
  });

  it.each(['normal', 'hard'] as const)('%s takes a win and blocks one', (level) => {
    const winning = stateFromBoard(boardWithRow('.1111'), {
      turn: { number: 9, activePlayerId: P1 },
    });
    expect(
      engine.applyAction(winning, choose(winning, P1, level), context(P1)).winnerPlayerIds,
    ).toEqual([P1]);

    const threatened = stateFromBoard(['22.......', ...boardWithRow('.1111').slice(1)], {
      turn: { number: 7, activePlayerId: P2 },
    });
    const block = choose(threatened, P2, level);
    expect(block.position.row).toBe(4);
    expect([0, 5]).toContain(block.position.col);
  });

  it('hard does not chase a five the blocked-ends rule would not count', () => {
    // Filling (4,1) would make a five blocked by 2 at both ends: no win, so no WIN value.
    const state = stateFromBoard(boardWithRow('2.11112'));
    const move = choose(state, P1, 'hard');
    expect(move.position).not.toEqual({ row: 4, col: 1 });
    expect(engine.applyAction(state, move, context(P1)).phase).toBe('PLAYING');
  });

  it('gets stronger with each level', () => {
    expect(winRate('normal', 'easy')).toBeGreaterThan(0.75);
    expect(winRate('hard', 'normal')).toBeGreaterThan(0.6);
  });
});
