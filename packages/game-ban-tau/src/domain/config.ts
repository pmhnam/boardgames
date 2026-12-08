import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';
import { packFleet } from '../random/random-fleet.js';

export const BAN_TAU_GAME_TYPE = 'ban-tau';
export const BAN_TAU_ENGINE_VERSION = 1;

export const PLAYER_COUNT = 2;

export interface BanTauConfig {
  /** Squares along each side of a player's waters. */
  boardSize: number;
  /** The length of each ship in a fleet. */
  fleet: number[];
}

export interface BanTauSettings {
  /** When on, a hit earns another shot; when off, every turn is a single shot. */
  hitShootsAgain: boolean;
}

export const DEFAULT_BAN_TAU_CONFIG: BanTauConfig = {
  boardSize: 10,
  fleet: [5, 4, 3, 3, 2],
};

export const DEFAULT_BAN_TAU_SETTINGS: BanTauSettings = {
  hitShootsAgain: true,
};

export const BOARD_SIZE_RANGE = [6, 15] as const;
export const FLEET_SIZE_RANGE = [1, 10] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseConfig(raw: unknown): ParseConfigResult<BanTauConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };
  const { boardSize, fleet } = raw;
  const [minSize, maxSize] = BOARD_SIZE_RANGE;
  if (
    !Number.isInteger(boardSize) ||
    (boardSize as number) < minSize ||
    (boardSize as number) > maxSize
  ) {
    return { ok: false, message: `boardSize must be an integer from ${minSize} to ${maxSize}.` };
  }
  const size = boardSize as number;
  const [minShips, maxShips] = FLEET_SIZE_RANGE;
  if (!Array.isArray(fleet) || fleet.length < minShips || fleet.length > maxShips) {
    return { ok: false, message: `fleet must list from ${minShips} to ${maxShips} ships.` };
  }
  for (const length of fleet) {
    if (!Number.isInteger(length) || (length as number) < 1 || (length as number) > size) {
      return { ok: false, message: `Every ship must be an integer length from 1 to ${size}.` };
    }
  }
  const lengths = fleet.map((length) => length as number);
  if (packFleet(lengths, size) === null) {
    return { ok: false, message: 'The fleet does not fit on the board.' };
  }
  return { ok: true, config: { boardSize: size, fleet: lengths } };
}

export function parseSettings(raw: unknown): ParseSettingsResult<BanTauSettings> {
  if (raw === undefined || raw === null) {
    return { ok: true, settings: { ...DEFAULT_BAN_TAU_SETTINGS } };
  }
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  const { hitShootsAgain } = raw;
  if (hitShootsAgain === undefined) return { ok: true, settings: { ...DEFAULT_BAN_TAU_SETTINGS } };
  if (typeof hitShootsAgain !== 'boolean') {
    return { ok: false, message: 'hitShootsAgain must be true or false.' };
  }
  return { ok: true, settings: { hitShootsAgain } };
}
