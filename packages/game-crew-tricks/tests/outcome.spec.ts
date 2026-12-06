import { describe, expect, it } from 'vitest';
import { CrewTricksRuleCodes } from '../src/domain/errors.js';
import {
  SPECTATOR,
  engine,
  expectRejected,
  play,
  playAll,
  signal,
  table,
  task,
  type PlaySpec,
} from './fixtures/states.js';

const WIN_SUN_3 = task('sun-3', { type: 'WIN_CARDS', cards: [{ suit: 'sun', rank: 3 }] });
const WIN_LEAF_2 = task('leaf-2', { type: 'WIN_CARDS', cards: [{ suit: 'leaf', rank: 2 }] });

/** p1 is to win the sun 3, and `leafHolder` the leaf 2, which only p3 can take. */
function start(leafHolder = 'p3') {
  return table({
    hands: [
      ['sun-9', 'leaf-3', 'wave-1'],
      ['sun-3', 'leaf-2', 'wave-2'],
      ['sun-4', 'leaf-9', 'wave-3'],
    ],
    tasks:
      leafHolder === 'p1'
        ? { p1: [WIN_SUN_3, WIN_LEAF_2] }
        : { p1: [WIN_SUN_3], [leafHolder]: [WIN_LEAF_2] },
  });
}

const LEAVES: PlaySpec[] = [
  ['p1', 'leaf-3'],
  ['p2', 'leaf-2'],
  ['p3', 'leaf-9'],
];

describe('the end of a match', () => {
  it('is a win for everyone the moment every task is done', () => {
    let state = playAll(start(), [
      ['p1', 'sun-9'],
      ['p2', 'sun-3'],
      ['p3', 'sun-4'],
    ]);
    expect(state.phase).toBe('PLAYING');
    expect(engine.getResult(state)).toBeNull();

    state = playAll(state, LEAVES);
    // A trick was still to play, but nothing is left to do.
    expect(state.phase).toBe('FINISHED');
    expect(state.outcome).toEqual({ result: 'WON', failedTaskId: null });
    expect(engine.getGameStatus(state)).toBe('finished');
    expect(engine.getResult(state)).toEqual({ winnerPlayerIds: ['p1', 'p2', 'p3'] });
    expect(engine.getCurrentPlayerIds(state)).toEqual([]);
  });

  it('is a loss for everyone the moment one task fails', () => {
    const state = playAll(start('p1'), LEAVES);
    expect(state.phase).toBe('FINISHED');
    expect(state.outcome).toEqual({ result: 'LOST', failedTaskId: 'leaf-2' });
    expect(engine.getResult(state)).toEqual({ winnerPlayerIds: [] });
  });

  it('tells the table why the match was lost', () => {
    const lost = playAll(start('p1'), LEAVES);
    expect(engine.getPublicView(lost, SPECTATOR).outcome).toEqual({
      result: 'LOST',
      failedTaskId: 'leaf-2',
      failure: { type: 'CARD_TAKEN', card: { suit: 'leaf', rank: 2 }, winnerId: 'p3' },
    });

    const won = playAll(start(), [['p1', 'sun-9'], ['p2', 'sun-3'], ['p3', 'sun-4'], ...LEAVES]);
    expect(engine.getPublicView(won, SPECTATOR).outcome).toEqual({
      result: 'WON',
      failedTaskId: null,
      failure: null,
    });
  });

  it('accepts nothing afterwards', () => {
    const state = playAll(start('p1'), LEAVES);
    expectRejected(state, 'p1', play('sun-9'), CrewTricksRuleCodes.GameNotPlaying);
    expectRejected(state, 'p1', signal('sun-9'), CrewTricksRuleCodes.GameNotPlaying);
  });

  it('leaves the state it was given untouched', () => {
    const before = start();
    const copy = JSON.parse(JSON.stringify(before)) as unknown;
    playAll(before, [
      ['p1', 'sun-9'],
      ['p2', 'sun-3'],
      ['p3', 'sun-4'],
    ]);
    expect(before).toEqual(copy);
  });
});
