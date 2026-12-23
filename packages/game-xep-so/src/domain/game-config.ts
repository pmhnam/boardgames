import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';
import { MAX_PLAYERS } from './config.js';
import { SUITS } from './tiles.js';

/** Everything an operator may tune. Stored in `game_configs`, one row per version. */
export interface XepSoConfig {
  /** Each suit runs from 1 to this. */
  maxValue: number;
  /** How many of every number tile there are. */
  copies: number;
  wilds: number;
  /** Tiles dealt to each player. */
  rackSize: number;
  wildPenalty: number;
  /** Opening totals a host may pick from, in the order offered. */
  openingPointsOptions: number[];
  /** One of the options. */
  defaultOpeningPoints: number;
  /** Seconds per turn a host may pick from, in the order offered. 0 is no clock. */
  turnSecondsOptions: number[];
  /** One of the options. */
  defaultTurnSeconds: number;
}

export interface XepSoSettings {
  openingPoints: number;
  /** 0 is no clock. */
  turnSeconds: number;
}

export const DEFAULT_XEP_SO_CONFIG: XepSoConfig = {
  maxValue: 13,
  copies: 2,
  wilds: 2,
  rackSize: 14,
  wildPenalty: 30,
  openingPointsOptions: [0, 30, 50],
  defaultOpeningPoints: 30,
  turnSecondsOptions: [0, 60, 90, 120, 180],
  defaultTurnSeconds: 120,
};

export const MAX_OPTIONS = 12;
export const MIN_TURN_SECONDS = 10;
export const MAX_TURN_SECONDS = 3600;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/** The whole numbers a config may hold, and the range each must be in. */
const NUMBER_RANGES = {
  // Runs need three values to exist, and a tile shows two digits.
  maxValue: [3, 20],
  // The bots' search is written for at most two of a tile.
  copies: [1, 2],
  wilds: [0, 4],
  rackSize: [3, 30],
  // At least 1: only an empty rack may be worth nothing.
  wildPenalty: [1, 200],
} as const;

function parseOptions(
  raw: unknown,
  field: string,
  allowed: (option: unknown) => option is number,
  range: string,
): { ok: true; options: number[] } | { ok: false; message: string } {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_OPTIONS) {
    return { ok: false, message: `${field} must list 1 to ${MAX_OPTIONS} options.` };
  }
  const options: number[] = [];
  for (const option of raw as unknown[]) {
    if (!allowed(option)) return { ok: false, message: `Each of ${field} must be ${range}.` };
    if (options.includes(option)) {
      return { ok: false, message: `Each of ${field} may be offered once.` };
    }
    options.push(option);
  }
  return { ok: true, options };
}

export function parseConfig(raw: unknown): ParseConfigResult<XepSoConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };

  const numbers = { maxValue: 0, copies: 0, wilds: 0, rackSize: 0, wildPenalty: 0 };
  for (const field of Object.keys(numbers) as Array<keyof typeof numbers>) {
    const [min, max] = NUMBER_RANGES[field];
    const value = raw[field];
    if (!isIntIn(value, min, max)) {
      return { ok: false, message: `${field} must be a whole number from ${min} to ${max}.` };
    }
    numbers[field] = value;
  }
  const tiles = SUITS.length * numbers.maxValue * numbers.copies + numbers.wilds;
  if (numbers.rackSize * MAX_PLAYERS >= tiles) {
    return {
      ok: false,
      message: `${MAX_PLAYERS} racks of ${numbers.rackSize} leave nothing to draw from ${tiles} tiles.`,
    };
  }

  // A whole suit laid out as one run. Asking for more, hardly anyone would ever open.
  const maxOpening = (numbers.maxValue * (numbers.maxValue + 1)) / 2;
  const opening = parseOptions(
    raw.openingPointsOptions,
    'openingPointsOptions',
    (option): option is number => isIntIn(option, 0, maxOpening),
    `a whole number from 0 to ${maxOpening}`,
  );
  if (!opening.ok) return opening;
  if (!opening.options.includes(raw.defaultOpeningPoints as number)) {
    return { ok: false, message: 'defaultOpeningPoints must be one of openingPointsOptions.' };
  }

  const turns = parseOptions(
    raw.turnSecondsOptions,
    'turnSecondsOptions',
    (option): option is number =>
      option === 0 || isIntIn(option, MIN_TURN_SECONDS, MAX_TURN_SECONDS),
    `0 (no clock) or a whole number from ${MIN_TURN_SECONDS} to ${MAX_TURN_SECONDS}`,
  );
  if (!turns.ok) return turns;
  if (!turns.options.includes(raw.defaultTurnSeconds as number)) {
    return { ok: false, message: 'defaultTurnSeconds must be one of turnSecondsOptions.' };
  }

  return {
    ok: true,
    config: {
      ...numbers,
      openingPointsOptions: opening.options,
      defaultOpeningPoints: raw.defaultOpeningPoints as number,
      turnSecondsOptions: turns.options,
      defaultTurnSeconds: raw.defaultTurnSeconds as number,
    },
  };
}

export function parseSettings(
  raw: unknown,
  config: XepSoConfig,
): ParseSettingsResult<XepSoSettings> {
  if (raw !== undefined && raw !== null && !isRecord(raw)) {
    return { ok: false, message: 'Settings must be an object.' };
  }
  const { openingPoints = config.defaultOpeningPoints, turnSeconds = config.defaultTurnSeconds } =
    raw ?? {};
  if (!config.openingPointsOptions.includes(openingPoints as number)) {
    return {
      ok: false,
      message: `openingPoints must be one of ${config.openingPointsOptions.join(', ')}.`,
    };
  }
  if (!config.turnSecondsOptions.includes(turnSeconds as number)) {
    return {
      ok: false,
      message: `turnSeconds must be one of ${config.turnSecondsOptions.join(', ')}.`,
    };
  }
  return {
    ok: true,
    settings: { openingPoints: openingPoints as number, turnSeconds: turnSeconds as number },
  };
}
