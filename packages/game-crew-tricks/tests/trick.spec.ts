import { describe, expect, it } from 'vitest';
import { CrewTricksRuleCodes } from '../src/domain/errors.js';
import {
  apply,
  engine,
  expectRejected,
  id,
  play,
  playAll,
  table,
  task,
  validate,
} from './fixtures/states.js';

/** A task that stays open, so that a match is not won before the rule under test is. */
const LAST = task('last', { type: 'WIN_TRICK_AT', position: 'LAST' });

function threeHanded(hands: string[][], leader = 'p1') {
  return table({ hands, leader, tasks: { p1: [LAST] } });
}

describe('playing a card', () => {
  it('goes round the table from the leader', () => {
    let state = threeHanded(
      [
        ['sun-1', 'sun-2'],
        ['sun-3', 'sun-4'],
        ['sun-5', 'sun-6'],
      ],
      'p2',
    );
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p2']);
    expectRejected(state, 'p1', play('sun-1'), CrewTricksRuleCodes.NotYourTurn);

    state = apply(state, 'p2', play('sun-3'));
    expect(state.players.p2?.hand).toEqual([id('sun-4')]);
    expect(state.trick.plays).toEqual([{ playerId: 'p2', cardId: id('sun-3') }]);
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p3']);

    state = apply(state, 'p3', play('sun-5'));
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p1']);
  });

  it('lets the leader play anything', () => {
    const state = threeHanded([['sun-1', 'leaf-2', 'star-1'], ['sun-3'], ['sun-5']]);
    for (const card of ['sun-1', 'leaf-2', 'star-1']) {
      expect(validate(state, 'p1', play(card))).toEqual({ valid: true });
    }
  });

  it('makes a player follow the suit led when they can', () => {
    const state = apply(
      threeHanded([['sun-1'], ['sun-3', 'leaf-9', 'star-2'], ['sun-5']]),
      'p1',
      play('sun-1'),
    );
    expectRejected(state, 'p2', play('leaf-9'), CrewTricksRuleCodes.MustFollowSuit);
    expectRejected(state, 'p2', play('star-2'), CrewTricksRuleCodes.MustFollowSuit);
    expect(validate(state, 'p2', play('sun-3'))).toEqual({ valid: true });
  });

  it('lets a player with none of the suit play anything, trump or not', () => {
    const state = apply(
      threeHanded([['sun-1'], ['leaf-9', 'star-2'], ['sun-5']]),
      'p1',
      play('sun-1'),
    );
    expect(validate(state, 'p2', play('leaf-9'))).toEqual({ valid: true });
    expect(validate(state, 'p2', play('star-2'))).toEqual({ valid: true });
  });

  it('makes a player follow a trump lead with a trump', () => {
    const state = apply(
      threeHanded([['star-1'], ['star-3', 'sun-9'], ['sun-5']]),
      'p1',
      play('star-1'),
    );
    expectRejected(state, 'p2', play('sun-9'), CrewTricksRuleCodes.MustFollowSuit);
    expect(validate(state, 'p2', play('star-3'))).toEqual({ valid: true });
  });

  it('refuses a card the player does not hold', () => {
    const state = threeHanded([['sun-1'], ['sun-3'], ['sun-5']]);
    expectRejected(state, 'p1', play('sun-3'), CrewTricksRuleCodes.CardNotInHand);
    expectRejected(
      state,
      'p1',
      { type: 'PLAY_CARD', cardId: 'nope' },
      CrewTricksRuleCodes.CardNotInHand,
    );
  });
});

describe('winning a trick', () => {
  const HANDS = [
    ['sun-4', 'leaf-1'],
    ['sun-7', 'leaf-2'],
    ['sun-2', 'leaf-3'],
  ];

  it('goes to the highest card of the suit led, who then leads', () => {
    const state = playAll(threeHanded(HANDS), [
      ['p1', 'sun-4'],
      ['p2', 'sun-7'],
      ['p3', 'sun-2'],
    ]);
    expect(state.tricks).toEqual([
      {
        leaderId: 'p1',
        winnerId: 'p2',
        plays: [
          { playerId: 'p1', cardId: id('sun-4') },
          { playerId: 'p2', cardId: id('sun-7') },
          { playerId: 'p3', cardId: id('sun-2') },
        ],
      },
    ]);
    expect(state.trick).toEqual({ leaderId: 'p2', plays: [] });
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p2']);
  });

  it('ignores a higher card of another suit', () => {
    const state = playAll(
      threeHanded([
        ['sun-4', 'leaf-1'],
        ['leaf-9', 'leaf-2'],
        ['sun-2', 'leaf-3'],
      ]),
      [
        ['p1', 'sun-4'],
        ['p2', 'leaf-9'],
        ['p3', 'sun-2'],
      ],
    );
    expect(state.tricks[0]?.winnerId).toBe('p1');
  });

  it('goes to a trump over any card of the suit led', () => {
    const state = playAll(
      threeHanded([
        ['sun-9', 'leaf-1'],
        ['star-1', 'leaf-2'],
        ['sun-2', 'leaf-3'],
      ]),
      [
        ['p1', 'sun-9'],
        ['p2', 'star-1'],
        ['p3', 'sun-2'],
      ],
    );
    expect(state.tricks[0]?.winnerId).toBe('p2');
  });

  it('goes to the highest trump when several are played', () => {
    const state = playAll(
      threeHanded([
        ['sun-9', 'leaf-1'],
        ['star-1', 'leaf-2'],
        ['star-3', 'leaf-3'],
      ]),
      [
        ['p1', 'sun-9'],
        ['p2', 'star-1'],
        ['p3', 'star-3'],
      ],
    );
    expect(state.tricks[0]?.winnerId).toBe('p3');
  });
});
