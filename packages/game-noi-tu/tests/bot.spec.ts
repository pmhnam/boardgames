import { BOT_LEVELS, type SeededRandom } from '@bgp/game-core';
import { playBotMatch } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { NoiTuBot, type NoiTuView } from '../src/index.js';
import { P1, P2, context, engine, play, stateAt } from './fixtures/states.js';

const fixedRandom: SeededRandom = {
  next: () => 0.9,
  int: () => 0,
  pick: <T>(items: readonly T[]) => items[0] as T,
  shuffle: <T>(items: readonly T[]) => [...items],
};

function viewOf(state: ReturnType<typeof stateAt>, playerId: string): NoiTuView {
  return engine.getPublicView(state, { type: 'player', playerId });
}

describe('Nối Từ bot', () => {
  it.each(BOT_LEVELS)(
    '%s plays only legal moves and finishes',
    (level) => {
      for (const seed of ['b1', 'b2']) {
        const { state } = playBotMatch(engine, NoiTuBot, { seed, levels: [level, level, level] });
        expect(engine.getGameStatus(state)).toBe('finished');
      }
    },
    30_000,
  );

  it('says a known word that follows', () => {
    const state = stateAt(['học sinh'], P1);
    for (const level of BOT_LEVELS) {
      const action = NoiTuBot.chooseAction({
        view: viewOf(state, P1),
        playerId: P1,
        level,
        random: fixedRandom,
      });
      expect(engine.validateAction(state, action, context(P1, 10)).valid).toBe(true);
    }
  });

  it('lets an unknown word of real syllables through, except at hard', () => {
    const state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: 'sinh mèo' });
    const vote = (level: 'easy' | 'normal' | 'hard') =>
      NoiTuBot.chooseAction({ view: viewOf(state, P2), playerId: P2, level, random: fixedRandom });
    expect(vote('easy')).toEqual({ type: 'VOTE', accept: true });
    expect(vote('normal')).toEqual({ type: 'VOTE', accept: true });
    expect(vote('hard')).toEqual({ type: 'VOTE', accept: false });
  });

  it('refuses a word with a syllable that is not one', () => {
    const state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: 'sinh xqz' });
    const action = NoiTuBot.chooseAction({
      view: viewOf(state, P2),
      playerId: P2,
      level: 'easy',
      random: fixedRandom,
    });
    expect(action).toEqual({ type: 'VOTE', accept: false });
  });

  it('gives up when it knows no word that follows', () => {
    const state = stateAt(['học xxxq'], P1);
    expect(
      NoiTuBot.chooseAction({
        view: viewOf(state, P1),
        playerId: P1,
        level: 'hard',
        random: fixedRandom,
      }),
    ).toEqual({ type: 'GIVE_UP' });
  });
});
