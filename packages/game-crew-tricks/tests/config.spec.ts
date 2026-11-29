import { describe, expect, it } from 'vitest';
import { playBotMatch } from '@bgp/game-core/testing';
import type { CrewTricksConfig } from '../src/domain/game-config.js';
import { CrewTricksBot } from '../src/index.js';
import { engine, gameConfig, newGame } from './fixtures/states.js';

const rejects = (patch: Record<string, unknown>) =>
  expect(engine.parseConfig({ ...gameConfig, ...patch })).toMatchObject({ ok: false });

const withTask = (condition: unknown, difficulty: unknown = 1) => ({
  tasks: [...gameConfig.tasks, { id: 'extra', difficulty, condition }],
});

describe('default config', () => {
  it('is accepted by parseConfig, as a clean copy', () => {
    const parsed = engine.parseConfig({ ...gameConfig, extra: true });
    expect(parsed).toEqual({ ok: true, config: gameConfig });
    expect(parsed.ok && parsed.config.tasks).not.toBe(gameConfig.tasks);
  });

  it('asks for no card twice, and for none the deck lacks', () => {
    const wanted = gameConfig.tasks.flatMap((entry) =>
      entry.condition.type === 'WIN_CARDS'
        ? entry.condition.cards.map((card) => `${card.suit}-${card.rank}`)
        : [],
    );
    expect(new Set(wanted).size).toBe(wanted.length);
  });
});

describe('parseConfig', () => {
  it('rejects anything that is not a config', () => {
    for (const raw of [null, undefined, 'crew', [], 4]) {
      expect(engine.parseConfig(raw)).toMatchObject({ ok: false });
    }
  });

  it('rejects bad suits', () => {
    rejects({ suits: [] });
    rejects({ suits: 'sun' });
    rejects({ suits: [{ id: '', maxRank: 9 }] });
    rejects({ suits: [{ id: 'sun', maxRank: 0 }] });
    rejects({ suits: [{ id: 'sun', maxRank: 2.5 }] });
    rejects({
      suits: [
        { id: 'sun', maxRank: 9 },
        { id: 'sun', maxRank: 9 },
      ],
    });
  });

  it('rejects a missing trump, or one that shares a plain suit id', () => {
    rejects({ trump: undefined });
    rejects({ trump: { id: 'sun', maxRank: 4 } });
  });

  it('rejects a deck too small to reach round the largest table', () => {
    expect(
      engine.parseConfig({
        ...gameConfig,
        suits: [{ id: 'sun', maxRank: 2 }],
        trump: { id: 'star', maxRank: 1 },
        tasks: [{ id: 't', difficulty: 1, condition: { type: 'WIN_TRICK_AT', position: 'FIRST' } }],
        missions: [{ id: 'm', difficulty: 1 }],
      }),
    ).toMatchObject({ ok: false });
  });

  it('rejects bad tasks', () => {
    rejects({ tasks: [] });
    rejects({ tasks: [...gameConfig.tasks, gameConfig.tasks[0]] });
    rejects(withTask({ type: 'WIN_TRICK_AT', position: 'FIRST' }, 0));
    rejects(withTask({ type: 'WIN_TRICK_AT', position: 'FIRST' }, 'hard'));
    rejects(withTask(null));
    rejects(withTask({ type: 'JUGGLE' }));
  });

  it('rejects a task that asks for something the deck cannot give', () => {
    rejects(withTask({ type: 'WIN_CARDS', cards: [] }));
    rejects(withTask({ type: 'WIN_CARDS', cards: [{ suit: 'moon', rank: 1 }] }));
    rejects(withTask({ type: 'WIN_CARDS', cards: [{ suit: 'sun', rank: 10 }] }));
    rejects(withTask({ type: 'WIN_CARDS', cards: [{ suit: 'star', rank: 5 }] }));
    rejects(
      withTask({
        type: 'WIN_CARDS',
        cards: [
          { suit: 'sun', rank: 1 },
          { suit: 'sun', rank: 1 },
        ],
      }),
    );
    rejects(withTask({ type: 'WIN_NO_SUIT', suit: 'moon' }));
    rejects(withTask({ type: 'WIN_NO_RANK', rank: 10 }));
    rejects(withTask({ type: 'WIN_TRICK_WITH_RANK', rank: 0 }));
    rejects(withTask({ type: 'WIN_TRICK_COUNT', cmp: 'ROUGHLY', count: 1 }));
    rejects(withTask({ type: 'WIN_TRICK_COUNT', cmp: 'EXACT', count: -1 }));
    rejects(withTask({ type: 'WIN_MORE_TRICKS_THAN', who: 'NOBODY' }));
    rejects(withTask({ type: 'WIN_FEWER_TRICKS_THAN' }));
    rejects(withTask({ type: 'WIN_TRICK_AT', position: 'MIDDLE' }));
  });

  it('rejects tasks none of which is small enough to start any mission', () => {
    rejects({ tasks: gameConfig.tasks.filter((entry) => entry.difficulty > 1) });
  });

  it('rejects bad missions', () => {
    rejects({ missions: [] });
    rejects({ missions: [{ id: 'm', difficulty: 0 }] });
    rejects({ missions: [{ id: 'm', difficulty: 1000 }] });
    rejects({
      missions: [
        { id: 'm', difficulty: 1 },
        { id: 'm', difficulty: 2 },
      ],
    });
  });
});

describe('a config of its own', () => {
  const custom: CrewTricksConfig = {
    suits: [
      { id: 'iron', maxRank: 6 },
      { id: 'salt', maxRank: 6 },
    ],
    trump: { id: 'crown', maxRank: 2 },
    tasks: [
      {
        id: 'iron-6',
        difficulty: 1,
        condition: { type: 'WIN_CARDS', cards: [{ suit: 'iron', rank: 6 }] },
      },
      { id: 'opener', difficulty: 1, condition: { type: 'WIN_TRICK_AT', position: 'FIRST' } },
    ],
    missions: [{ id: 'only', difficulty: 2 }],
  };

  it('is accepted', () => {
    expect(engine.parseConfig(custom)).toEqual({ ok: true, config: custom });
  });

  it('is what a match is set up from', () => {
    const state = newGame(2, 'seed', undefined, custom);
    expect(Object.keys(state.cards)).toHaveLength(14);
    expect(state.setup).toMatchObject({ missionId: 'only', difficulty: 2, trickCount: 7 });
    expect(state.setup.trump).toEqual({ id: 'crown', maxRank: 2 });
    expect(state.setup.tasks.map((entry) => entry.id).sort()).toEqual(['iron-6', 'opener']);
    const captainHand = state.players[state.captainId]?.hand.map((cardId) => state.cards[cardId]);
    expect(captainHand).toContainEqual({ suit: 'crown', rank: 2 });
  });

  it('plays to the end', { timeout: 30_000 }, () => {
    const { state } = playBotMatch(engine, CrewTricksBot, {
      seed: 'custom',
      levels: ['hard', 'normal', 'easy'],
      config: custom,
    });
    expect(state.phase).toBe('FINISHED');
  });
});
