import { describe, expect, it } from 'vitest';
import {
  SPECTATOR,
  apply,
  asPlayer,
  engine,
  id,
  newGame,
  play,
  signal,
  table,
  task,
} from './fixtures/states.js';

const WIN_SUN_3 = task('sun-3', { type: 'WIN_CARDS', cards: [{ suit: 'sun', rank: 3 }] });
const NO_EMBER = task('no-ember', { type: 'WIN_NO_SUIT', suit: 'ember' });

function start() {
  return table({
    hands: [
      ['sun-9', 'leaf-9', 'wave-1'],
      ['sun-3', 'leaf-2', 'wave-2'],
      ['sun-4', 'leaf-3', 'wave-3'],
    ],
    tasks: { p1: [WIN_SUN_3], p2: [NO_EMBER] },
  });
}

describe('view', () => {
  it('shows a player their own hand and what they may do', () => {
    const view = engine.getPublicView(start(), asPlayer('p1'));
    expect(view.me?.hand).toEqual([
      { id: id('sun-9'), suit: 'sun', rank: 9 },
      { id: id('leaf-9'), suit: 'leaf', rank: 9 },
      { id: id('wave-1'), suit: 'wave', rank: 1 },
    ]);
    expect(view.me?.legal).toEqual({
      prompt: 'PLAY_CARD',
      taskIds: [],
      cardIds: [id('sun-9'), id('leaf-9'), id('wave-1')],
      signalCardIds: [id('sun-9'), id('leaf-9'), id('wave-1')],
    });
    expect(view.currentPlayerId).toBe('p1');
  });

  it('offers a waiting player a signal but no card', () => {
    const view = engine.getPublicView(start(), asPlayer('p2'));
    expect(view.me?.legal).toMatchObject({ prompt: null, cardIds: [] });
    expect(view.me?.legal.signalCardIds).toHaveLength(3);
  });

  it('narrows the playable cards to the suit led, and keeps signals for whoever is to play', () => {
    const state = apply(start(), 'p1', play('leaf-9'));
    expect(engine.getPublicView(state, asPlayer('p2')).me?.legal).toEqual({
      prompt: 'PLAY_CARD',
      taskIds: [],
      cardIds: [id('leaf-2')],
      signalCardIds: [id('sun-3'), id('leaf-2'), id('wave-2')],
    });
    expect(engine.getPublicView(state, asPlayer('p3')).me?.legal.signalCardIds).toEqual([]);
  });

  it('shows other hands as a count, to players and spectators alike', () => {
    const state = start();
    const mine = new Set(state.players.p1?.hand);
    const hidden = Object.keys(state.cards).filter((cardId) => !mine.has(cardId));

    const asP1 = engine.getPublicView(state, asPlayer('p1'));
    expect(asP1.players.map((player) => player.handCount)).toEqual([3, 3, 3]);
    const text = JSON.stringify(asP1);
    for (const cardId of hidden) expect(text).not.toContain(`"${cardId}"`);

    const watching = engine.getPublicView(state, SPECTATOR);
    expect(watching.me).toBeNull();
    const watched = JSON.stringify(watching);
    for (const cardId of Object.keys(state.cards)) expect(watched).not.toContain(`"${cardId}"`);
  });

  it('shows everyone the tasks, where they stand, and the tricks played', () => {
    let state = apply(start(), 'p1', play('sun-9'));
    state = apply(state, 'p2', play('sun-3'));
    const mid = engine.getPublicView(state, SPECTATOR);
    expect(mid.trick).toEqual({
      leaderId: 'p1',
      winnerId: null,
      plays: [
        { playerId: 'p1', card: { id: id('sun-9'), suit: 'sun', rank: 9 } },
        { playerId: 'p2', card: { id: id('sun-3'), suit: 'sun', rank: 3 } },
      ],
    });

    state = apply(state, 'p3', play('sun-4'));
    const view = engine.getPublicView(state, SPECTATOR);
    expect(view.players.map((player) => player.tricksWon)).toEqual([1, 0, 0]);
    expect(view.players[0]).toMatchObject({ isCaptain: true, handCount: 2 });
    expect(view.players[0]?.tasks).toEqual([
      { id: 'sun-3', difficulty: 1, condition: WIN_SUN_3.condition, status: 'DONE' },
    ]);
    expect(view.players[1]?.tasks[0]?.status).toBe('OPEN');
    expect(view.tricks).toHaveLength(1);
    expect(view.tricks[0]).toMatchObject({ leaderId: 'p1', winnerId: 'p1' });
    expect(view.trick.plays).toEqual([]);
    expect(view.trickCount).toBe(3);
  });

  it('shows a signal to everyone, and whether the card is still held', () => {
    let state = apply(start(), 'p2', signal('sun-3'));
    let view = engine.getPublicView(state, asPlayer('p3'));
    expect(view.players[1]?.signal).toEqual({
      card: { id: id('sun-3'), suit: 'sun', rank: 3 },
      kind: 'ONLY',
      trickNumber: 0,
      inHand: true,
    });

    state = apply(state, 'p1', play('sun-9'));
    state = apply(state, 'p2', play('sun-3'));
    view = engine.getPublicView(state, asPlayer('p3'));
    expect(view.players[1]?.signal?.inHand).toBe(false);
  });

  it('shows the draft pool and who is to pick', () => {
    const state = newGame(4, 'seed', 'm04');
    const view = engine.getPublicView(state, asPlayer(state.captainId));
    expect(view.phase).toBe('DRAFT');
    expect(view.mission).toEqual({ id: 'm04', difficulty: 4 });
    expect(view.draftPool.map((entry) => entry.id)).toEqual(state.draft?.pool);
    expect(view.me?.legal.prompt).toBe('TAKE_TASK');
    expect(view.suits.map((suit) => suit.id)).toEqual(['sun', 'leaf', 'wave', 'ember']);
    expect(view.trump).toEqual({ id: 'star', maxRank: 4 });
  });

  it('hands out copies, never the state itself', () => {
    const state = start();
    const view = engine.getPublicView(state, asPlayer('p1'));
    expect(view.players[0]?.tasks[0]?.condition).not.toBe(state.setup.tasks[0]?.condition);
    expect(view.suits).not.toBe(state.setup.suits);
  });
});
