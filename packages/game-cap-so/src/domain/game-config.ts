import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';

/** Everything an operator may tune. Stored in `game_configs`, one row per version. */
export interface CapSoConfig {
  /** How many numbers sit in one row of the board. */
  columns: number;
  /** How many numbers the board starts with. */
  initialCount: number;
  /** The digits the starting numbers are drawn from, each equally likely. */
  digits: number[];
  /** How many times the table may add numbers, unless the host picks otherwise. */
  defaultAdds: number;
  /** The most a host may pick. */
  maxAdds: number;
}

export interface CapSoSettings {
  /** How many times the whole table may add numbers, shared between the players. */
  adds: number;
}

export const DEFAULT_CAP_SO_CONFIG: CapSoConfig = {
  columns: 9,
  initialCount: 27,
  digits: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  defaultAdds: 5,
  maxAdds: 8,
};

export const MIN_COLUMNS = 3;
export const MAX_COLUMNS = 12;
export const MIN_INITIAL_COUNT = 2;
export const MAX_INITIAL_COUNT = 200;
/** Each add can double the board, so this keeps the longest board bounded. */
export const ADDS_CEILING = 10;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

export function parseConfig(raw: unknown): ParseConfigResult<CapSoConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };
  const { columns, initialCount, digits, defaultAdds, maxAdds } = raw;

  if (!isIntIn(columns, MIN_COLUMNS, MAX_COLUMNS)) {
    return {
      ok: false,
      message: `columns must be an integer from ${MIN_COLUMNS} to ${MAX_COLUMNS}.`,
    };
  }
  if (!isIntIn(initialCount, MIN_INITIAL_COUNT, MAX_INITIAL_COUNT)) {
    return {
      ok: false,
      message: `initialCount must be an integer from ${MIN_INITIAL_COUNT} to ${MAX_INITIAL_COUNT}.`,
    };
  }
  if (
    !Array.isArray(digits) ||
    digits.length === 0 ||
    !digits.every((digit) => isIntIn(digit, 1, 9)) ||
    new Set(digits).size !== digits.length
  ) {
    return { ok: false, message: 'digits must be a non-empty list of distinct digits 1 to 9.' };
  }
  if (!isIntIn(maxAdds, 0, ADDS_CEILING)) {
    return { ok: false, message: `maxAdds must be an integer from 0 to ${ADDS_CEILING}.` };
  }
  if (!isIntIn(defaultAdds, 0, maxAdds)) {
    return { ok: false, message: 'defaultAdds must be an integer from 0 to maxAdds.' };
  }

  return {
    ok: true,
    config: {
      columns,
      initialCount,
      digits: [...(digits as number[])],
      defaultAdds,
      maxAdds,
    },
  };
}

export function parseSettings(
  raw: unknown,
  config: CapSoConfig,
): ParseSettingsResult<CapSoSettings> {
  if (raw === undefined || raw === null)
    return { ok: true, settings: { adds: config.defaultAdds } };
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  if (raw.adds === undefined) return { ok: true, settings: { adds: config.defaultAdds } };
  if (!isIntIn(raw.adds, 0, config.maxAdds)) {
    return { ok: false, message: `adds must be an integer from 0 to ${config.maxAdds}.` };
  }
  return { ok: true, settings: { adds: raw.adds } };
}
