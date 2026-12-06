import { BOT_LEVELS, createSeededRandom, type BotLevel } from '@bgp/game-core';
import { playBotMatch } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { OAnQuanBot, OAnQuanGame, type OAnQuanState } from '../src/index.js';
import { context, P1, stateFrom } from './fixtures/states.js';

const engine = OAnQuanGame.engine;
const seeds = Array.from({ length: 5 }, (_, index) => `seed-${index}`);

/** How often `level` wins against `opponent`, playing each seed from both seats. */
function winRate(level: BotLevel, opponent: BotLevel): number {
  let wins = 0;
  let games = 0;
  for (const seed of seeds) {
    for (const levels of [
      [level, opponent],
      [opponent, level],
    ] as BotLevel[][]) {
      const { state } = playBotMatch(engine, OAnQuanBot, { seed, levels });
      const me = levels[0] === level ? 'p1' : 'p2';
      games += 1;
      if (state.winnerPlayerIds[0] === me) wins += 1;
    }
  }
  return wins / games;
}

function choose(state: OAnQuanState, playerId: string, level: BotLevel) {
  const view = engine.getPublicView(state, { type: 'player', playerId });
  return OAnQuanBot.chooseAction({ view, playerId, level, random: createSeededRandom('r') });
}

// Whole matches are slow on the CI runner.
describe('Ô Ăn Quan bot', { timeout: 30_000 }, () => {
  it.each(BOT_LEVELS)('%s only plays legal moves and finishes the game', (level) => {
    for (const seed of seeds.slice(0, 2)) {
      const { state } = playBotMatch(engine, OAnQuanBot, { seed, levels: [level, level] });
      expect(engine.getGameStatus(state)).toBe('finished');
    }
  });

  it('is deterministic for the same view and seed', () => {
    const state = stateFrom([0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5]);
    for (const level of BOT_LEVELS) {
      expect(choose(state, P1, level)).toEqual(choose(state, P1, level));
    }
  });

  it('refuses to move when it has no move', () => {
    const state = stateFrom([0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5]);
    expect(() => choose(state, 'p2', 'easy')).toThrow();
  });

  it.each(['normal', 'hard'] as const)('%s takes the biggest capture on offer', (level) => {
    // Sowing pit 1 anticlockwise takes the 6 in pit 5; pit 3 clockwise takes only the 2 in pit 11.
    const state = stateFrom([0, 2, 0, 1, 0, 6, 0, 0, 0, 0, 0, 2], { quan: [false, true] });
    const action = choose(state, P1, level);
    expect(action).toEqual({ type: 'SOW', pit: 1, direction: 'ccw' });
    expect(engine.applyAction(state, action, context(P1)).capturedDan[0]).toBe(6);
  });

  it('hard gives up a capture that would cost it a quan', () => {
    // The greedy move, pit 5 clockwise, lets P2 answer with a far bigger capture; hard sees it.
    const state = stateFrom([7, 0, 0, 3, 0, 1, 1, 0, 0, 0, 2, 0], {
      quan: [true, false],
      capturedDan: [31, 5],
      capturedQuan: [0, 1],
    });
    const greedy = choose(state, P1, 'normal');
    const careful = choose(state, P1, 'hard');
    expect(greedy).toEqual({ type: 'SOW', pit: 5, direction: 'cw' });
    expect(careful).toEqual({ type: 'SOW', pit: 3, direction: 'cw' });

    /** P1's lead once P2 has made its best immediate reply. */
    const leadAfter = (action: typeof greedy) => {
      const mine = engine.applyAction(state, action, context(P1));
      const reply = choose(mine, 'p2', 'normal');
      const { scores } = engine.getPublicView(engine.applyAction(mine, reply, context('p2')), {
        type: 'spectator',
      });
      return (scores[0] ?? 0) - (scores[1] ?? 0);
    };
    expect(leadAfter(greedy)).toBeLessThan(0);
    expect(leadAfter(careful)).toBeGreaterThan(16);
  });

  it('gets stronger with each level', () => {
    expect(winRate('normal', 'easy')).toBeGreaterThan(0.6);
    expect(winRate('hard', 'easy')).toBeGreaterThan(0.7);
    expect(winRate('hard', 'normal')).toBeGreaterThanOrEqual(0.5);
  });
});
