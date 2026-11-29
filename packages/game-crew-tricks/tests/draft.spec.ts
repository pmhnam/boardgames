import { describe, expect, it } from 'vitest';
import { CrewTricksRuleCodes } from '../src/domain/errors.js';
import {
  apply,
  engine,
  expectRejected,
  play,
  signal,
  table,
  take,
  task,
  validate,
} from './fixtures/states.js';

const HANDS = [
  ['sun-1', 'sun-2'],
  ['leaf-1', 'leaf-2'],
  ['wave-1', 'wave-2'],
];

const A = task('a', { type: 'WIN_CARDS', cards: [{ suit: 'sun', rank: 9 }] });
const B = task('b', { type: 'WIN_TRICK_AT', position: 'LAST' });
const C = task('c', { type: 'WIN_NO_SUIT', suit: 'ember' });
const D = task('d', { type: 'WIN_NO_RANK', rank: 9 });
const BEAT_CAPTAIN = task('beat', { type: 'WIN_MORE_TRICKS_THAN', who: 'CAPTAIN' });
const UNDER_CAPTAIN = task('under', { type: 'WIN_FEWER_TRICKS_THAN', who: 'CAPTAIN' });

describe('draft', () => {
  it('goes round the table from the captain until the pool is empty', () => {
    let state = table({ hands: HANDS, captain: 'p2', pool: [A, B, C, D] });
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p2']);

    state = apply(state, 'p2', take('c'));
    expect(state.players.p2?.taskIds).toEqual(['c']);
    expect(state.draft).toEqual({ pool: ['a', 'b', 'd'], playerId: 'p3' });

    state = apply(state, 'p3', take('a'));
    state = apply(state, 'p1', take('d'));
    // More tasks than players: the captain takes a second.
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p2']);
    expect(state.phase).toBe('DRAFT');

    state = apply(state, 'p2', take('b'));
    expect(state.players.p2?.taskIds).toEqual(['c', 'b']);
    expect(state.draft).toBeNull();
    expect(state.phase).toBe('PLAYING');
    expect(engine.getCurrentPlayerIds(state)).toEqual(['p2']);
  });

  it('refuses a task that is not in the pool', () => {
    const state = apply(table({ hands: HANDS, pool: [A, B] }), 'p1', take('a'));
    expectRejected(state, 'p2', take('a'), CrewTricksRuleCodes.TaskNotAvailable);
    expectRejected(state, 'p2', take('nope'), CrewTricksRuleCodes.TaskNotAvailable);
  });

  it('refuses a player whose turn it is not', () => {
    const state = table({ hands: HANDS, pool: [A, B] });
    expectRejected(state, 'p2', take('a'), CrewTricksRuleCodes.NotYourTurn);
    expectRejected(state, 'stranger', take('a'), CrewTricksRuleCodes.NotYourTurn);
  });

  it('refuses cards and signals until every task is taken', () => {
    const state = table({ hands: HANDS, pool: [A] });
    expectRejected(state, 'p1', play('sun-1'), CrewTricksRuleCodes.WrongAction);
    expectRejected(state, 'p1', signal('sun-1'), CrewTricksRuleCodes.SignalNotAllowedNow);
  });

  it('refuses a task once the draft is over', () => {
    const state = table({ hands: HANDS, tasks: { p1: [A] } });
    expectRejected(state, 'p1', take('a'), CrewTricksRuleCodes.WrongAction);
  });

  it('keeps tasks measured against the captain away from the captain', () => {
    const state = table({ hands: HANDS, pool: [BEAT_CAPTAIN, UNDER_CAPTAIN, A] });
    expectRejected(state, 'p1', take('beat'), CrewTricksRuleCodes.TaskNotAvailable);
    expectRejected(state, 'p1', take('under'), CrewTricksRuleCodes.TaskNotAvailable);
    expect(validate(state, 'p1', take('a'))).toEqual({ valid: true });

    const next = apply(state, 'p1', take('a'));
    expect(validate(next, 'p2', take('beat'))).toEqual({ valid: true });
  });

  it('lets the captain take one when the pool holds nothing else', () => {
    const state = table({ hands: HANDS, pool: [BEAT_CAPTAIN] });
    expect(validate(state, 'p1', take('beat'))).toEqual({ valid: true });
  });

  it('settles at once a task the hands cannot satisfy', () => {
    const greedy = task('greedy', { type: 'WIN_TRICK_COUNT', cmp: 'AT_LEAST', count: 3 });
    const state = apply(table({ hands: HANDS, pool: [greedy] }), 'p1', take('greedy'));
    expect(state.phase).toBe('FINISHED');
    expect(state.outcome).toEqual({ result: 'LOST', failedTaskId: 'greedy' });
  });
});
