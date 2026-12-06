import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';

/** One sheet a host may pick: the numbers 1 to `count`, laid out `columns` to a row. */
export interface TimSoBoard {
  count: number;
  columns: number;
}

/** Everything an operator may tune. Stored in `game_configs`, one row per version. */
export interface TimSoConfig {
  /** The sheets on offer, in the order the host sees them. */
  boards: TimSoBoard[];
  /** The `count` of the sheet a room gets unless its host picks another. */
  defaultCount: number;
}

export interface TimSoSettings {
  /** Which sheet to play: the `count` of one of the config's boards. */
  count: number;
}

export const DEFAULT_TIM_SO_CONFIG: TimSoConfig = {
  boards: [
    { count: 100, columns: 10 },
    { count: 50, columns: 5 },
  ],
  defaultCount: 100,
};

export const MIN_COUNT = 2;
export const MAX_COUNT = 400;
export const MIN_COLUMNS = 2;
export const MAX_COLUMNS = 20;
export const MAX_BOARDS = 8;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

export function parseConfig(raw: unknown): ParseConfigResult<TimSoConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };
  const { boards, defaultCount } = raw;

  if (!Array.isArray(boards) || boards.length === 0 || boards.length > MAX_BOARDS) {
    return { ok: false, message: `boards must list 1 to ${MAX_BOARDS} boards.` };
  }
  const parsed: TimSoBoard[] = [];
  for (const board of boards as unknown[]) {
    if (!isRecord(board)) return { ok: false, message: 'Each board must be an object.' };
    const { count, columns } = board;
    if (!isIntIn(count, MIN_COUNT, MAX_COUNT)) {
      return {
        ok: false,
        message: `A board's count must be an integer from ${MIN_COUNT} to ${MAX_COUNT}.`,
      };
    }
    if (!isIntIn(columns, MIN_COLUMNS, MAX_COLUMNS)) {
      return {
        ok: false,
        message: `A board's columns must be an integer from ${MIN_COLUMNS} to ${MAX_COLUMNS}.`,
      };
    }
    if (parsed.some((other) => other.count === count)) {
      return { ok: false, message: 'Each board must have a different count.' };
    }
    parsed.push({ count, columns });
  }
  if (!parsed.some((board) => board.count === defaultCount)) {
    return { ok: false, message: 'defaultCount must be the count of one of the boards.' };
  }

  return { ok: true, config: { boards: parsed, defaultCount: defaultCount as number } };
}

export function parseSettings(
  raw: unknown,
  config: TimSoConfig,
): ParseSettingsResult<TimSoSettings> {
  const defaults: TimSoSettings = { count: config.defaultCount };
  if (raw === undefined || raw === null) return { ok: true, settings: defaults };
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  if (raw.count === undefined) return { ok: true, settings: defaults };
  const board = config.boards.find((candidate) => candidate.count === raw.count);
  if (!board) return { ok: false, message: 'count must be one of the boards on offer.' };
  return { ok: true, settings: { count: board.count } };
}
