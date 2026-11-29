import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';
import type { Card, SuitConfig } from './cards.js';
import { MAX_PLAYERS } from './config.js';
import {
  DEFAULT_MISSION_DIFFICULTIES,
  DEFAULT_SUITS,
  DEFAULT_TASKS,
  DEFAULT_TRUMP,
} from './default-content.js';
import {
  COUNT_COMPARISONS,
  RIVALS,
  TRICK_POSITIONS,
  type TaskCondition,
  type TaskDef,
} from './tasks.js';

/** A mission asks for tasks worth this much in all. */
export interface MissionConfig {
  id: string;
  difficulty: number;
}

/** Everything an operator may tune. Stored in `game_configs`, one row per version. */
export interface CrewTricksConfig {
  /** The plain suits, each running from 1 to its `maxRank`. */
  suits: SuitConfig[];
  /** The suit that beats the others. Whoever is dealt its highest card is the captain. */
  trump: SuitConfig;
  tasks: TaskDef[];
  /** In the order hosts are offered them. */
  missions: MissionConfig[];
}

export interface CrewTricksSettings {
  missionId: string;
}

/** What a match keeps of the config. The engine reads this, never the config, after setup. */
export interface CrewTricksSetup {
  suits: SuitConfig[];
  trump: SuitConfig;
  missionId: string;
  difficulty: number;
  /** The tasks drawn for this match, in the order they were drawn. */
  tasks: TaskDef[];
  /** How many tricks the hands last: the smallest hand dealt. */
  trickCount: number;
}

export const DEFAULT_CREW_TRICKS_CONFIG: CrewTricksConfig = {
  suits: DEFAULT_SUITS,
  trump: DEFAULT_TRUMP,
  tasks: DEFAULT_TASKS,
  missions: DEFAULT_MISSION_DIFFICULTIES.map((difficulty, index) => ({
    id: `m${String(index + 1).padStart(2, '0')}`,
    difficulty,
  })),
};

const MAX_SUITS = 8;
const MAX_RANK = 20;
const MAX_TASKS = 200;
const MAX_MISSIONS = 100;
const MAX_DIFFICULTY = 20;
const MAX_TASK_CARDS = 4;
const MAX_ID_LENGTH = 40;

/** Every card of a config, plain suits first, each suit from its lowest rank. */
export function buildDeck(config: Pick<CrewTricksConfig, 'suits' | 'trump'>): Card[] {
  return [...config.suits, config.trump].flatMap((suit) =>
    Array.from({ length: suit.maxRank }, (_, index) => ({ suit: suit.id, rank: index + 1 })),
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseSettings(
  raw: unknown,
  config: CrewTricksConfig,
): ParseSettingsResult<CrewTricksSettings> {
  const first = config.missions[0];
  if (!first) return { ok: false, message: 'The config has no missions.' };
  if (raw === undefined || raw === null) return { ok: true, settings: { missionId: first.id } };
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  if (raw.missionId === undefined) return { ok: true, settings: { missionId: first.id } };
  const mission = config.missions.find((candidate) => candidate.id === raw.missionId);
  if (!mission) return { ok: false, message: 'missionId is not a mission of this game.' };
  return { ok: true, settings: { missionId: mission.id } };
}

class ConfigError extends Error {}

function fail(message: string): never {
  throw new ConfigError(message);
}

function parseInteger(value: unknown, what: string, min: number, max: number): number {
  if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
    fail(`${what} must be an integer from ${min} to ${max}.`);
  }
  return value as number;
}

function parseId(value: unknown, what: string): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_ID_LENGTH) {
    fail(`${what} must be a string of 1 to ${MAX_ID_LENGTH} characters.`);
  }
  return value;
}

function parseList(value: unknown, what: string, max: number): unknown[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > max) {
    fail(`${what} must be a list of 1 to ${max} entries.`);
  }
  return value;
}

function parseOneOf<T extends string>(value: unknown, what: string, options: readonly T[]): T {
  if (!options.includes(value as T)) fail(`${what} must be one of ${options.join(', ')}.`);
  return value as T;
}

function parseSuit(raw: unknown, at: string): SuitConfig {
  if (!isRecord(raw)) fail(`${at} must be an object.`);
  return {
    id: parseId(raw.id, `${at}.id`),
    maxRank: parseInteger(raw.maxRank, `${at}.maxRank`, 1, MAX_RANK),
  };
}

function requireUnique(ids: string[], what: string): void {
  if (new Set(ids).size !== ids.length) fail(`${what} must have distinct ids.`);
}

interface Deck {
  suits: Map<string, number>;
  size: number;
  highestRank: number;
}

function parseCondition(raw: unknown, at: string, deck: Deck): TaskCondition {
  if (!isRecord(raw) || typeof raw.type !== 'string') fail(`${at} must be an object with a type.`);
  const suit = (value: unknown, where: string): string => {
    if (typeof value !== 'string' || !deck.suits.has(value)) fail(`${where} is not a suit.`);
    return value;
  };
  const rank = (value: unknown, where: string): number =>
    parseInteger(value, where, 1, deck.highestRank);

  switch (raw.type) {
    case 'WIN_CARDS': {
      const cards = parseList(raw.cards, `${at}.cards`, MAX_TASK_CARDS).map((entry, index) => {
        const where = `${at}.cards[${index}]`;
        if (!isRecord(entry)) fail(`${where} must be an object.`);
        const suitId = suit(entry.suit, `${where}.suit`);
        return {
          suit: suitId,
          rank: parseInteger(entry.rank, `${where}.rank`, 1, deck.suits.get(suitId) ?? 0),
        };
      });
      requireUnique(
        cards.map((card) => `${card.suit}:${card.rank}`),
        `${at}.cards`,
      );
      return { type: 'WIN_CARDS', cards };
    }
    case 'WIN_NO_SUIT':
      return { type: 'WIN_NO_SUIT', suit: suit(raw.suit, `${at}.suit`) };
    case 'WIN_NO_RANK':
      return { type: 'WIN_NO_RANK', rank: rank(raw.rank, `${at}.rank`) };
    case 'WIN_TRICK_COUNT':
      return {
        type: 'WIN_TRICK_COUNT',
        cmp: parseOneOf(raw.cmp, `${at}.cmp`, COUNT_COMPARISONS),
        count: parseInteger(raw.count, `${at}.count`, 0, deck.size),
      };
    case 'WIN_MORE_TRICKS_THAN':
    case 'WIN_FEWER_TRICKS_THAN':
      return { type: raw.type, who: parseOneOf(raw.who, `${at}.who`, RIVALS) };
    case 'WIN_TRICK_AT':
      return {
        type: 'WIN_TRICK_AT',
        position: parseOneOf(raw.position, `${at}.position`, TRICK_POSITIONS),
      };
    case 'WIN_TRICK_WITH_RANK':
      return { type: 'WIN_TRICK_WITH_RANK', rank: rank(raw.rank, `${at}.rank`) };
    default:
      return fail(`${at}.type is not a kind of task.`);
  }
}

/**
 * Accepts only configs every mission of which can be set up and played to the end: a deck
 * that reaches round the largest table, tasks that name cards the deck holds, and missions
 * the tasks can fill.
 */
export function parseConfig(raw: unknown): ParseConfigResult<CrewTricksConfig> {
  try {
    if (!isRecord(raw)) fail('Config must be an object.');

    const suits = parseList(raw.suits, 'suits', MAX_SUITS).map((entry, index) =>
      parseSuit(entry, `suits[${index}]`),
    );
    const trump = parseSuit(raw.trump, 'trump');
    requireUnique([...suits.map((suit) => suit.id), trump.id], 'suits and trump');

    const all = [...suits, trump];
    const deck: Deck = {
      suits: new Map(all.map((suit) => [suit.id, suit.maxRank])),
      size: all.reduce((sum, suit) => sum + suit.maxRank, 0),
      highestRank: Math.max(...all.map((suit) => suit.maxRank)),
    };
    if (deck.size < MAX_PLAYERS) fail(`The deck must hold at least ${MAX_PLAYERS} cards.`);

    const tasks = parseList(raw.tasks, 'tasks', MAX_TASKS).map((entry, index) => {
      const at = `tasks[${index}]`;
      if (!isRecord(entry)) fail(`${at} must be an object.`);
      return {
        id: parseId(entry.id, `${at}.id`),
        difficulty: parseInteger(entry.difficulty, `${at}.difficulty`, 1, MAX_DIFFICULTY),
        condition: parseCondition(entry.condition, `${at}.condition`, deck),
      };
    });
    requireUnique(
      tasks.map((task) => task.id),
      'tasks',
    );
    // Drawing skips tasks too big for what is left of a mission, so a task of 1 is what
    // guarantees that every mission gets at least one.
    if (!tasks.some((task) => task.difficulty === 1)) {
      fail('tasks must include one of difficulty 1.');
    }
    const available = tasks.reduce((sum, task) => sum + task.difficulty, 0);

    const missions = parseList(raw.missions, 'missions', MAX_MISSIONS).map((entry, index) => {
      const at = `missions[${index}]`;
      if (!isRecord(entry)) fail(`${at} must be an object.`);
      return {
        id: parseId(entry.id, `${at}.id`),
        difficulty: parseInteger(entry.difficulty, `${at}.difficulty`, 1, available),
      };
    });
    requireUnique(
      missions.map((mission) => mission.id),
      'missions',
    );

    return { ok: true, config: { suits, trump, tasks, missions } };
  } catch (error) {
    if (error instanceof ConfigError) return { ok: false, message: error.message };
    throw error;
  }
}
