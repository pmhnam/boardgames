import { describe, expect, it } from 'vitest';
import { CrewTricksRuleCodes } from '../src/domain/errors.js';
import {
  apply,
  engine,
  expectRejected,
  id,
  play,
  signal,
  table,
  task,
  validate,
} from './fixtures/states.js';

const LAST = task('last', { type: 'WIN_TRICK_AT', position: 'LAST' });

function start() {
  return table({
    hands: [
      ['sun-2', 'sun-5', 'sun-8', 'leaf-4', 'star-3'],
      ['sun-1', 'leaf-1', 'leaf-9', 'wave-1', 'wave-2'],
      ['sun-3', 'leaf-2', 'ember-1', 'ember-2', 'ember-3'],
    ],
    tasks: { p1: [LAST] },
  });
}

describe('signalling', () => {
  it.each([
    ['sun-8', 'HIGHEST'],
    ['sun-2', 'LOWEST'],
    ['leaf-4', 'ONLY'],
  ])('shows %s as the %s of its suit', (card, kind) => {
    const state = apply(start(), 'p1', signal(card));
    expect(state.players.p1?.signal).toEqual({ cardId: id(card), kind, trickNumber: 0 });
    // The card stays in the hand, and the turn does not pass.
    expect(state.players.p1?.hand).toContain(id(card));
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p1']);
  });

  it('is open to a player whose turn it is not', () => {
    const state = apply(start(), 'p3', signal('ember-3'));
    expect(state.players.p3?.signal?.kind).toBe('HIGHEST');
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p1']);
  });

  it('refuses a card between others of its suit', () => {
    expectRejected(start(), 'p1', signal('sun-5'), CrewTricksRuleCodes.SignalCardNotAllowed);
  });

  it('refuses a trump', () => {
    expectRejected(start(), 'p1', signal('star-3'), CrewTricksRuleCodes.SignalCardNotAllowed);
  });

  it('refuses a card the player does not hold', () => {
    expectRejected(start(), 'p1', signal('leaf-9'), CrewTricksRuleCodes.CardNotInHand);
  });

  it('is allowed once per player', () => {
    const state = apply(start(), 'p1', signal('sun-8'));
    expectRejected(state, 'p1', signal('sun-2'), CrewTricksRuleCodes.SignalAlreadyUsed);
    expect(validate(state, 'p2', signal('sun-1'))).toEqual({ valid: true });
  });

  it('is refused mid-trick to anyone but the player about to play', () => {
    const state = apply(start(), 'p1', play('sun-2'));
    expectRejected(state, 'p3', signal('ember-3'), CrewTricksRuleCodes.SignalNotAllowedNow);
    expectRejected(state, 'p1', signal('sun-8'), CrewTricksRuleCodes.SignalNotAllowedNow);
    expect(validate(state, 'p2', signal('leaf-9'))).toEqual({ valid: true });

    // Signalling on your turn does not use the turn up.
    const signalled = apply(state, 'p2', signal('leaf-9'));
    expect(signalled.players.p2?.signal).toMatchObject({ kind: 'HIGHEST', trickNumber: 0 });
    expect(engine.getCurrentPlayerIds(signalled)).toEqual(['p2']);
  });

  it('is open to everyone again once the trick is over', () => {
    let state = apply(start(), 'p1', play('sun-2'));
    state = apply(state, 'p2', play('sun-1'));
    state = apply(state, 'p3', play('sun-3'));
    state = apply(state, 'p2', signal('leaf-9'));
    expect(state.players.p2?.signal).toEqual({
      cardId: id('leaf-9'),
      kind: 'HIGHEST',
      trickNumber: 1,
    });
  });
});
