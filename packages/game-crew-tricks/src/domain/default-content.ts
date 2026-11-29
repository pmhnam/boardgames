import type { Card, SuitConfig } from './cards.js';
import type { TaskCondition, TaskDef } from './tasks.js';

export const DEFAULT_SUITS: SuitConfig[] = [
  { id: 'sun', maxRank: 9 },
  { id: 'leaf', maxRank: 9 },
  { id: 'wave', maxRank: 9 },
  { id: 'ember', maxRank: 9 },
];

export const DEFAULT_TRUMP: SuitConfig = { id: 'star', maxRank: 4 };

function task(id: string, difficulty: number, condition: TaskCondition): TaskDef {
  return { id, difficulty, condition };
}

function win(id: string, difficulty: number, ...cards: Card[]): TaskDef {
  return task(id, difficulty, { type: 'WIN_CARDS', cards });
}

const card = (suit: string, rank: number): Card => ({ suit, rank });

/** No card is asked for by two tasks, so no two of them can clash outright. */
export const DEFAULT_TASKS: TaskDef[] = [
  win('win-sun-7', 1, card('sun', 7)),
  win('win-leaf-6', 1, card('leaf', 6)),
  win('win-wave-5', 1, card('wave', 5)),
  win('win-ember-8', 1, card('ember', 8)),
  win('win-ember-4', 1, card('ember', 4)),
  win('win-sun-3', 2, card('sun', 3)),
  win('win-wave-2', 2, card('wave', 2)),
  win('win-leaf-1', 2, card('leaf', 1)),
  win('win-star-2', 2, card('star', 2)),
  win('win-nines', 2, card('sun', 9), card('leaf', 9)),
  win('win-sun-5-wave-8', 2, card('sun', 5), card('wave', 8)),
  win('win-ones', 3, card('wave', 1), card('ember', 1)),
  task('no-leaf', 2, { type: 'WIN_NO_SUIT', suit: 'leaf' }),
  task('no-ember', 2, { type: 'WIN_NO_SUIT', suit: 'ember' }),
  task('no-nines', 2, { type: 'WIN_NO_RANK', rank: 9 }),
  task('no-ones', 2, { type: 'WIN_NO_RANK', rank: 1 }),
  task('tricks-exactly-1', 2, { type: 'WIN_TRICK_COUNT', cmp: 'EXACT', count: 1 }),
  task('tricks-exactly-2', 2, { type: 'WIN_TRICK_COUNT', cmp: 'EXACT', count: 2 }),
  task('tricks-none', 3, { type: 'WIN_TRICK_COUNT', cmp: 'EXACT', count: 0 }),
  task('tricks-at-least-3', 1, { type: 'WIN_TRICK_COUNT', cmp: 'AT_LEAST', count: 3 }),
  task('tricks-at-most-1', 2, { type: 'WIN_TRICK_COUNT', cmp: 'AT_MOST', count: 1 }),
  task('more-than-everyone', 2, { type: 'WIN_MORE_TRICKS_THAN', who: 'EVERYONE' }),
  task('more-than-captain', 2, { type: 'WIN_MORE_TRICKS_THAN', who: 'CAPTAIN' }),
  task('fewer-than-everyone', 3, { type: 'WIN_FEWER_TRICKS_THAN', who: 'EVERYONE' }),
  task('fewer-than-captain', 2, { type: 'WIN_FEWER_TRICKS_THAN', who: 'CAPTAIN' }),
  task('first-trick', 1, { type: 'WIN_TRICK_AT', position: 'FIRST' }),
  task('last-trick', 2, { type: 'WIN_TRICK_AT', position: 'LAST' }),
  task('with-a-6', 2, { type: 'WIN_TRICK_WITH_RANK', rank: 6 }),
  task('with-a-2', 3, { type: 'WIN_TRICK_WITH_RANK', rank: 2 }),
];

export const DEFAULT_MISSION_DIFFICULTIES = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12];
