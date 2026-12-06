import { describe, expect, it } from 'vitest';
import type { TaskCondition } from '../src/domain/tasks.js';
import { getTaskFailure, getTaskStatus } from '../src/rules/task.rules.js';
import { table, task, type PlaySpec } from './fixtures/states.js';

type Trick = { winner: string; plays: PlaySpec[] };

interface Options {
  holder?: string;
  captain?: string;
}

/** Three players, three tricks in all, with the tricks given already played. */
function positionFor(condition: TaskCondition, tricks: Trick[], options: Options = {}) {
  const holder = options.holder ?? 'p1';
  const held = task('t', condition);
  const left = 3 - tricks.length;
  const state = table({
    hands: [
      ['wave-1', 'wave-2', 'wave-3'].slice(0, left),
      ['wave-4', 'wave-5', 'wave-6'].slice(0, left),
      ['wave-7', 'wave-8', 'wave-9'].slice(0, left),
    ],
    tasks: { [holder]: [held] },
    captain: options.captain ?? 'p1',
    tricks,
    trickCount: 3,
  });
  return { state, holder, held };
}

function statusFor(condition: TaskCondition, tricks: Trick[], options: Options = {}) {
  const { state, holder, held } = positionFor(condition, tricks, options);
  return getTaskStatus(state, holder, held);
}

function failureFor(condition: TaskCondition, tricks: Trick[], options: Options = {}) {
  const { state, holder, held } = positionFor(condition, tricks, options);
  return getTaskFailure(state, holder, held);
}

const trick = (winner: string, ...cards: [string, string, string]): Trick => ({
  winner,
  plays: [
    ['p1', cards[0]],
    ['p2', cards[1]],
    ['p3', cards[2]],
  ],
});

const P1_SUNS = trick('p1', 'sun-9', 'sun-3', 'sun-4');
const P2_SUNS = trick('p2', 'sun-1', 'sun-8', 'sun-2');
const P1_LEAVES = trick('p1', 'leaf-9', 'leaf-3', 'leaf-4');
const P2_LEAVES = trick('p2', 'leaf-1', 'leaf-8', 'leaf-2');
const P3_EMBERS = trick('p3', 'ember-1', 'ember-2', 'ember-8');
const P1_EMBERS = trick('p1', 'ember-9', 'ember-3', 'ember-4');

describe('WIN_CARDS', () => {
  const both: TaskCondition = {
    type: 'WIN_CARDS',
    cards: [
      { suit: 'sun', rank: 3 },
      { suit: 'leaf', rank: 4 },
    ],
  };

  it('is open until every card is won', () => {
    expect(statusFor(both, [])).toBe('OPEN');
    expect(statusFor(both, [P1_SUNS])).toBe('OPEN');
    expect(statusFor(both, [P1_SUNS, P1_LEAVES])).toBe('DONE');
  });

  it('fails as soon as someone else wins one of them', () => {
    expect(statusFor(both, [P1_SUNS, { ...P1_LEAVES, winner: 'p3' }])).toBe('FAILED');
    expect(statusFor(both, [P2_LEAVES, { ...P1_SUNS, winner: 'p2' }])).toBe('FAILED');
  });

  it('fails if a card was never played', () => {
    expect(statusFor(both, [P1_SUNS, P3_EMBERS, P1_EMBERS])).toBe('FAILED');
  });
});

describe('WIN_NO_SUIT', () => {
  const noSun: TaskCondition = { type: 'WIN_NO_SUIT', suit: 'sun' };

  it('fails on winning a card of the suit', () => {
    expect(statusFor(noSun, [P1_SUNS])).toBe('FAILED');
  });

  it('is open while tricks remain, and done at the end', () => {
    expect(statusFor(noSun, [P2_SUNS, P1_LEAVES])).toBe('OPEN');
    expect(statusFor(noSun, [P2_SUNS, P1_LEAVES, P3_EMBERS])).toBe('DONE');
  });
});

describe('WIN_NO_RANK', () => {
  const noNines: TaskCondition = { type: 'WIN_NO_RANK', rank: 9 };

  it('fails on winning a card of the rank, in any suit', () => {
    expect(statusFor(noNines, [P2_SUNS, P1_LEAVES])).toBe('FAILED');
  });

  it('is done at the end otherwise', () => {
    expect(statusFor(noNines, [P2_SUNS])).toBe('OPEN');
    expect(statusFor(noNines, [P2_SUNS, P2_LEAVES, P3_EMBERS])).toBe('DONE');
  });
});

describe('WIN_TRICK_COUNT', () => {
  const count = (cmp: 'EXACT' | 'AT_LEAST' | 'AT_MOST', n: number): TaskCondition => ({
    type: 'WIN_TRICK_COUNT',
    cmp,
    count: n,
  });

  it('AT_LEAST is done on reaching the count, failed once out of reach', () => {
    expect(statusFor(count('AT_LEAST', 2), [P1_SUNS])).toBe('OPEN');
    expect(statusFor(count('AT_LEAST', 2), [P1_SUNS, P1_LEAVES])).toBe('DONE');
    expect(statusFor(count('AT_LEAST', 2), [P2_SUNS, P2_LEAVES])).toBe('FAILED');
  });

  it('AT_MOST fails on going over, and is done only at the end', () => {
    expect(statusFor(count('AT_MOST', 1), [P1_SUNS])).toBe('OPEN');
    expect(statusFor(count('AT_MOST', 1), [P1_SUNS, P1_LEAVES])).toBe('FAILED');
    expect(statusFor(count('AT_MOST', 1), [P1_SUNS, P2_LEAVES, P3_EMBERS])).toBe('DONE');
  });

  it('EXACT fails on going over or falling out of reach, and is done only at the end', () => {
    expect(statusFor(count('EXACT', 1), [P1_SUNS])).toBe('OPEN');
    expect(statusFor(count('EXACT', 1), [P1_SUNS, P1_LEAVES])).toBe('FAILED');
    expect(statusFor(count('EXACT', 2), [P2_SUNS, P2_LEAVES])).toBe('FAILED');
    expect(statusFor(count('EXACT', 1), [P1_SUNS, P2_LEAVES, P3_EMBERS])).toBe('DONE');
    expect(statusFor(count('EXACT', 0), [P2_SUNS, P2_LEAVES, P3_EMBERS])).toBe('DONE');
  });
});

describe('WIN_MORE_TRICKS_THAN', () => {
  const everyone: TaskCondition = { type: 'WIN_MORE_TRICKS_THAN', who: 'EVERYONE' };
  const captain: TaskCondition = { type: 'WIN_MORE_TRICKS_THAN', who: 'CAPTAIN' };

  it('EVERYONE is settled as soon as the lead cannot change', () => {
    expect(statusFor(everyone, [P1_SUNS])).toBe('OPEN');
    expect(statusFor(everyone, [P1_SUNS, P1_LEAVES])).toBe('DONE');
    expect(statusFor(everyone, [P2_SUNS, P2_LEAVES])).toBe('FAILED');
  });

  it('EVERYONE fails on a tie for most', () => {
    expect(statusFor(everyone, [P1_SUNS, P2_LEAVES, P3_EMBERS])).toBe('FAILED');
  });

  it('CAPTAIN looks at the captain alone', () => {
    const options = { holder: 'p2', captain: 'p3' };
    // p1 has more tricks than p2, but p1 is not the captain.
    expect(statusFor(captain, [P1_SUNS, P1_LEAVES, P2_SUNS], options)).toBe('DONE');
    expect(statusFor(captain, [P2_SUNS, P3_EMBERS, P1_LEAVES], options)).toBe('FAILED');
  });

  it('CAPTAIN cannot be met by the captain', () => {
    expect(statusFor(captain, [P1_SUNS, P1_LEAVES, P1_EMBERS])).toBe('FAILED');
  });
});

describe('WIN_FEWER_TRICKS_THAN', () => {
  const everyone: TaskCondition = { type: 'WIN_FEWER_TRICKS_THAN', who: 'EVERYONE' };
  const captain: TaskCondition = { type: 'WIN_FEWER_TRICKS_THAN', who: 'CAPTAIN' };

  it('EVERYONE needs each other player strictly ahead', () => {
    expect(statusFor(everyone, [P2_SUNS])).toBe('OPEN');
    expect(statusFor(everyone, [P2_SUNS, P3_EMBERS])).toBe('OPEN');
    expect(statusFor(everyone, [P2_SUNS, P3_EMBERS, P2_LEAVES])).toBe('DONE');
    // p3 ends level with p1 on none.
    expect(statusFor(everyone, [P2_SUNS, P2_LEAVES, { ...P3_EMBERS, winner: 'p2' }])).toBe(
      'FAILED',
    );
  });

  it('EVERYONE fails once a rival can no longer get ahead', () => {
    expect(statusFor(everyone, [P1_SUNS, P1_LEAVES])).toBe('FAILED');
  });

  it('CAPTAIN looks at the captain alone', () => {
    const options = { holder: 'p2', captain: 'p3' };
    expect(statusFor(captain, [P3_EMBERS, P1_SUNS, P1_LEAVES], options)).toBe('DONE');
    expect(statusFor(captain, [P2_SUNS, P3_EMBERS, P1_LEAVES], options)).toBe('FAILED');
  });
});

describe('WIN_TRICK_AT', () => {
  const first: TaskCondition = { type: 'WIN_TRICK_AT', position: 'FIRST' };
  const last: TaskCondition = { type: 'WIN_TRICK_AT', position: 'LAST' };

  it('FIRST is settled by the first trick', () => {
    expect(statusFor(first, [])).toBe('OPEN');
    expect(statusFor(first, [P1_SUNS])).toBe('DONE');
    expect(statusFor(first, [P2_SUNS])).toBe('FAILED');
  });

  it('LAST is settled by the last trick', () => {
    expect(statusFor(last, [P1_SUNS, P1_LEAVES])).toBe('OPEN');
    expect(statusFor(last, [P2_SUNS, P2_LEAVES, P1_EMBERS])).toBe('DONE');
    expect(statusFor(last, [P1_SUNS, P1_LEAVES, P3_EMBERS])).toBe('FAILED');
  });
});

describe('WIN_TRICK_WITH_RANK', () => {
  const withNine: TaskCondition = { type: 'WIN_TRICK_WITH_RANK', rank: 9 };
  const withThree: TaskCondition = { type: 'WIN_TRICK_WITH_RANK', rank: 3 };

  it('is done on winning a trick with a card of the rank from your own hand', () => {
    expect(statusFor(withNine, [P1_SUNS])).toBe('DONE');
  });

  it('is not met by a card of the rank that someone else played into the trick', () => {
    expect(statusFor(withThree, [P1_SUNS])).toBe('OPEN');
  });

  it('fails if it never happens', () => {
    expect(statusFor(withNine, [P2_SUNS, P2_LEAVES, P3_EMBERS])).toBe('FAILED');
  });
});

describe('why a task failed', () => {
  const sun3: TaskCondition = { type: 'WIN_CARDS', cards: [{ suit: 'sun', rank: 3 }] };

  it('says nothing while the task is open or done', () => {
    expect(failureFor(sun3, [])).toBeNull();
    expect(failureFor(sun3, [P1_SUNS])).toBeNull();
  });

  it('names the card that got away and who took it', () => {
    const both: TaskCondition = {
      type: 'WIN_CARDS',
      cards: [
        { suit: 'sun', rank: 9 },
        { suit: 'ember', rank: 1 },
      ],
    };
    expect(failureFor(both, [P1_SUNS, P3_EMBERS])).toEqual({
      type: 'CARD_TAKEN',
      card: { suit: 'ember', rank: 1 },
      winnerId: 'p3',
    });
  });

  it('names the forbidden card the holder won', () => {
    expect(failureFor({ type: 'WIN_NO_SUIT', suit: 'sun' }, [P2_LEAVES, P1_SUNS])).toEqual({
      type: 'CARD_WON',
      card: { suit: 'sun', rank: 9 },
    });
    expect(failureFor({ type: 'WIN_NO_RANK', rank: 4 }, [P1_SUNS])).toEqual({
      type: 'CARD_WON',
      card: { suit: 'sun', rank: 4 },
    });
  });

  it('counts the tricks when there are too many or too few left', () => {
    const atMostOne: TaskCondition = { type: 'WIN_TRICK_COUNT', cmp: 'AT_MOST', count: 1 };
    expect(failureFor(atMostOne, [P1_SUNS, P1_LEAVES])).toEqual({
      type: 'TOO_MANY_TRICKS',
      won: 2,
    });
    const atLeastTwo: TaskCondition = { type: 'WIN_TRICK_COUNT', cmp: 'AT_LEAST', count: 2 };
    expect(failureFor(atLeastTwo, [P2_SUNS, P2_LEAVES])).toEqual({
      type: 'TOO_FEW_TRICKS',
      won: 0,
      left: 1,
    });
    const exactlyThree: TaskCondition = { type: 'WIN_TRICK_COUNT', cmp: 'EXACT', count: 3 };
    expect(failureFor(exactlyThree, [P2_SUNS])).toEqual({
      type: 'TOO_FEW_TRICKS',
      won: 0,
      left: 2,
    });
  });

  it('names the rival who can no longer be passed, or kept ahead', () => {
    expect(
      failureFor({ type: 'WIN_MORE_TRICKS_THAN', who: 'EVERYONE' }, [P2_SUNS, P2_LEAVES]),
    ).toEqual({ type: 'CANNOT_PASS', rivalId: 'p2' });
    expect(
      failureFor({ type: 'WIN_FEWER_TRICKS_THAN', who: 'CAPTAIN' }, [P1_SUNS, P1_LEAVES], {
        captain: 'p3',
      }),
    ).toEqual({ type: 'CANNOT_STAY_BELOW', rivalId: 'p3' });
  });

  it('names who took the trick the task wanted', () => {
    expect(failureFor({ type: 'WIN_TRICK_AT', position: 'FIRST' }, [P2_SUNS])).toEqual({
      type: 'TRICK_TAKEN',
      winnerId: 'p2',
    });
  });

  it('says the hands ran out for a task that never came about', () => {
    expect(
      failureFor({ type: 'WIN_TRICK_WITH_RANK', rank: 7 }, [P1_SUNS, P1_LEAVES, P1_EMBERS]),
    ).toEqual({ type: 'NEVER_HAPPENED' });
  });
});
