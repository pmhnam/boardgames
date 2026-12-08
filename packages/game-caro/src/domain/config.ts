import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';

export const CARO_GAME_TYPE = 'caro';
export const CARO_ENGINE_VERSION = 2;

export const PLAYER_COUNT = 2;

export interface CaroConfig {
  /** The board is square, boardSize × boardSize. */
  boardSize: number;
  /** How many stones in a row win. */
  winLength: number;
}

export interface CaroSettings {
  /**
   * When on, a row whose two ends are both held by the opponent does not win. The board's edge
   * does not count as a block.
   */
  blockedEndsRule: boolean;
}

export const DEFAULT_CARO_CONFIG: CaroConfig = {
  boardSize: 15,
  winLength: 5,
};

export const DEFAULT_CARO_SETTINGS: CaroSettings = {
  blockedEndsRule: true,
};

export const MIN_BOARD_SIZE = 9;
export const MAX_BOARD_SIZE = 25;
export const MIN_WIN_LENGTH = 4;
export const MAX_WIN_LENGTH = 6;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntegerIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

export function parseConfig(raw: unknown): ParseConfigResult<CaroConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };
  const { boardSize, winLength } = raw;

  if (!isIntegerIn(boardSize, MIN_BOARD_SIZE, MAX_BOARD_SIZE)) {
    return {
      ok: false,
      message: `boardSize must be an integer from ${MIN_BOARD_SIZE} to ${MAX_BOARD_SIZE}.`,
    };
  }
  if (!isIntegerIn(winLength, MIN_WIN_LENGTH, MAX_WIN_LENGTH)) {
    return {
      ok: false,
      message: `winLength must be an integer from ${MIN_WIN_LENGTH} to ${MAX_WIN_LENGTH}.`,
    };
  }

  return { ok: true, config: { boardSize, winLength } };
}

export function parseSettings(raw: unknown): ParseSettingsResult<CaroSettings> {
  if (raw === undefined || raw === null)
    return { ok: true, settings: { ...DEFAULT_CARO_SETTINGS } };
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  const { blockedEndsRule } = raw;
  if (blockedEndsRule === undefined) return { ok: true, settings: { ...DEFAULT_CARO_SETTINGS } };
  if (typeof blockedEndsRule !== 'boolean') {
    return { ok: false, message: 'blockedEndsRule must be true or false.' };
  }
  return { ok: true, settings: { blockedEndsRule } };
}
