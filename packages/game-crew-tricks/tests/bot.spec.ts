import { describe, expect, it } from 'vitest';
import { createSeededRandom, type BotLevel } from '@bgp/game-core';
import { playBotMatch } from '@bgp/game-core/testing';
import type { CrewTricksState } from '../src/domain/state.js';
import { CrewTricksBot } from '../src/index.js';
import { asPlayer, engine, id, table, task } from './fixtures/states.js';

function playMatch(seed: string, levels: BotLevel[], missionId = 'm06') {
  return playBotMatch(engine, CrewTricksBot, { seed, levels, settings: { missionId } });
}

function choose(state: CrewTricksState, playerId: string, level: BotLevel) {
  return CrewTricksBot.chooseAction({
    view: engine.getPublicView(state, asPlayer(playerId)),
    playerId,
    level,
    random: createSeededRandom('bot'),
  });
}

/** Whole matches are slow on the CI runner: few of them, with room to spare. */
describe('bots', { timeout: 30_000 }, () => {
  // playBotMatch throws on any illegal action, so reaching the end is the assertion.
  it.each<[number, BotLevel]>([
    [2, 'easy'],
    [3, 'normal'],
    [4, 'hard'],
    [5, 'hard'],
    [5, 'easy'],
  ])('play a legal match to the end: %i seats, %s', (count, level) => {
    const { state } = playMatch(`bots-${count}-${level}`, Array<BotLevel>(count).fill(level));
    expect(state.phase).toBe('FINISHED');
    expect(state.outcome).not.toBeNull();
  });

  it('keep the cards whole: every card is in one hand or one trick', () => {
    const { state } = playMatch('whole', ['hard', 'normal', 'easy', 'hard']);
    const held = state.seatOrder.flatMap((playerId) => state.players[playerId]?.hand ?? []);
    const played = state.tricks.flatMap((trick) => trick.plays.map((entry) => entry.cardId));
    const all = [...held, ...played, ...state.trick.plays.map((entry) => entry.cardId)];
    expect(all).toHaveLength(40);
    expect(new Set(all).size).toBe(40);
    for (const trick of state.tricks) {
      expect(trick.plays.map((entry) => entry.playerId).sort()).toEqual(
        [...state.seatOrder].sort(),
      );
    }
    expect(state.tricks.length).toBeLessThanOrEqual(state.setup.trickCount);
  });

  it('play the same match from the same seed', () => {
    const levels: BotLevel[] = ['hard', 'normal', 'easy'];
    expect(playMatch('twice', levels)).toEqual(playMatch('twice', levels));
  });

  it('win more often when they think', () => {
    const wins = (level: BotLevel) =>
      Array.from({ length: 12 }, (_, index) =>
        playMatch(`skill-${index}`, Array<BotLevel>(4).fill(level), 'm03'),
      ).filter(({ state }) => state.outcome?.result === 'WON').length;
    expect(wins('hard')).toBeGreaterThan(wins('easy'));
  });
});

describe('a thinking bot', () => {
  const WIN_SUN_3 = task('sun-3', { type: 'WIN_CARDS', cards: [{ suit: 'sun', rank: 3 }] });

  it('takes the trick that holds the card it was asked to win', () => {
    const state = table({
      hands: [['wave-1'], ['sun-3', 'leaf-1'], ['sun-2', 'sun-9']],
      tasks: { p3: [WIN_SUN_3] },
      leader: 'p2',
      plays: [['p2', 'sun-3']],
      trickCount: 2,
    });
    expect(choose(state, 'p3', 'normal')).toEqual({ type: 'PLAY_CARD', cardId: id('sun-9') });
  });

  it('on hard, stays under a teammate who needs the trick', () => {
    const state = table({
      hands: [['sun-9', 'sun-1'], ['leaf-1'], ['sun-2', 'sun-8']],
      tasks: { p2: [WIN_SUN_3] },
      leader: 'p2',
      plays: [
        ['p2', 'sun-5'],
        ['p3', 'sun-3'],
      ],
      trickCount: 2,
    });
    expect(choose(state, 'p1', 'hard')).toEqual({ type: 'PLAY_CARD', cardId: id('sun-1') });
    // Minding only its own business, it has no reason to hold the 9 back.
    expect(choose(state, 'p1', 'normal')).toMatchObject({ type: 'PLAY_CARD' });
  });

  it('on hard, signals a card that a task asks for', () => {
    const state = table({
      hands: [
        ['sun-3', 'sun-7', 'wave-1'],
        ['leaf-1', 'leaf-2', 'leaf-3'],
        ['sun-2', 'sun-8', 'wave-4'],
      ],
      tasks: { p2: [WIN_SUN_3] },
    });
    expect(choose(state, 'p1', 'hard')).toEqual({ type: 'SIGNAL', cardId: id('sun-3') });
    expect(choose(state, 'p1', 'normal')).toMatchObject({ type: 'PLAY_CARD' });
  });
});
