import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';

export const O_AN_QUAN_GAME_TYPE = 'o-an-quan';
export const O_AN_QUAN_ENGINE_VERSION = 1;

export const PLAYER_COUNT = 2;

export interface OAnQuanConfig {
  /** Small squares on each player's side. */
  cellsPerSide: number;
  /** Stones (dân) each small square starts with. */
  danPerCell: number;
  /** What a captured quan is worth, in dân. */
  quanValue: number;
  /** With the quan non rule on, a quan with fewer dân than this beside it cannot be captured. */
  quanNonMinDan: number;
  /** The match is scored as it stands once this many turns have been played. */
  maxTurns: number;
}

export interface OAnQuanSettings {
  /** When on, a quan cannot be captured until its pit holds enough dân. */
  quanNonRule: boolean;
}

export const DEFAULT_O_AN_QUAN_CONFIG: OAnQuanConfig = {
  cellsPerSide: 5,
  danPerCell: 5,
  quanValue: 10,
  quanNonMinDan: 5,
  maxTurns: 300,
};

export const DEFAULT_O_AN_QUAN_SETTINGS: OAnQuanSettings = {
  quanNonRule: true,
};

const RANGES: Record<keyof OAnQuanConfig, readonly [number, number]> = {
  cellsPerSide: [3, 9],
  danPerCell: [1, 10],
  quanValue: [1, 20],
  quanNonMinDan: [1, 20],
  maxTurns: [20, 2000],
};

const CONFIG_KEYS = [
  'cellsPerSide',
  'danPerCell',
  'quanValue',
  'quanNonMinDan',
  'maxTurns',
] as const satisfies readonly (keyof OAnQuanConfig)[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseConfig(raw: unknown): ParseConfigResult<OAnQuanConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };
  const config = { ...DEFAULT_O_AN_QUAN_CONFIG };
  for (const key of CONFIG_KEYS) {
    const value = raw[key];
    const [min, max] = RANGES[key];
    if (!Number.isInteger(value) || (value as number) < min || (value as number) > max) {
      return { ok: false, message: `${key} must be an integer from ${min} to ${max}.` };
    }
    config[key] = value as number;
  }
  return { ok: true, config };
}

export function parseSettings(raw: unknown): ParseSettingsResult<OAnQuanSettings> {
  if (raw === undefined || raw === null) {
    return { ok: true, settings: { ...DEFAULT_O_AN_QUAN_SETTINGS } };
  }
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  const { quanNonRule } = raw;
  if (quanNonRule === undefined) return { ok: true, settings: { ...DEFAULT_O_AN_QUAN_SETTINGS } };
  if (typeof quanNonRule !== 'boolean') {
    return { ok: false, message: 'quanNonRule must be true or false.' };
  }
  return { ok: true, settings: { quanNonRule } };
}
