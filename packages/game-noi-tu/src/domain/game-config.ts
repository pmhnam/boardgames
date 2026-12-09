import type { ParseConfigResult, ParseSettingsResult } from '@bgp/game-core';
import { normalizeWord } from '../dictionary/normalize.js';

/** Everything an operator may tune. Stored in `game_configs`, one row per version. */
export interface NoiTuConfig {
  /** Seconds per turn a host may pick from, in the order offered. */
  turnSecondsOptions: number[];
  /** What a room gets unless its host picks otherwise. One of the options. */
  defaultTurnSeconds: number;
  /** How long the others have to vote on a word the dictionary does not know. */
  voteSeconds: number;
  /** Two-syllable words to allow on top of the bundled dictionary. */
  addedWords: string[];
  /** Two-syllable words never to allow, even if the dictionary has them or a vote would. */
  removedWords: string[];
}

export interface NoiTuSettings {
  turnSeconds: number;
}

export const DEFAULT_NOI_TU_CONFIG: NoiTuConfig = {
  turnSecondsOptions: [10, 15, 20, 30, 45, 60],
  defaultTurnSeconds: 20,
  voteSeconds: 15,
  addedWords: [],
  removedWords: [],
};

export const MIN_SECONDS = 3;
export const MAX_SECONDS = 600;
export const MAX_OPTIONS = 12;
export const MAX_LISTED_WORDS = 5000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntIn(value: unknown, min: number, max: number): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function parseWords(
  raw: unknown,
  field: string,
): { ok: true; words: string[] } | { ok: false; message: string } {
  if (!Array.isArray(raw) || raw.length > MAX_LISTED_WORDS) {
    return { ok: false, message: `${field} must be a list of at most ${MAX_LISTED_WORDS} words.` };
  }
  const words = new Set<string>();
  for (const entry of raw as unknown[]) {
    const word = typeof entry === 'string' ? normalizeWord(entry) : null;
    if (word === null) {
      return { ok: false, message: `${field}: "${String(entry)}" is not a two-syllable word.` };
    }
    words.add(word);
  }
  return { ok: true, words: [...words].sort() };
}

export function parseConfig(raw: unknown): ParseConfigResult<NoiTuConfig> {
  if (!isRecord(raw)) return { ok: false, message: 'Config must be an object.' };
  const { turnSecondsOptions, defaultTurnSeconds, voteSeconds } = raw;

  if (
    !Array.isArray(turnSecondsOptions) ||
    turnSecondsOptions.length === 0 ||
    turnSecondsOptions.length > MAX_OPTIONS
  ) {
    return { ok: false, message: `turnSecondsOptions must list 1 to ${MAX_OPTIONS} options.` };
  }
  const options: number[] = [];
  for (const option of turnSecondsOptions as unknown[]) {
    if (!isIntIn(option, MIN_SECONDS, MAX_SECONDS)) {
      return {
        ok: false,
        message: `Each turn length must be a whole number of seconds from ${MIN_SECONDS} to ${MAX_SECONDS}.`,
      };
    }
    if (options.includes(option)) {
      return { ok: false, message: 'Each turn length may be offered once.' };
    }
    options.push(option);
  }
  if (!options.includes(defaultTurnSeconds as number)) {
    return { ok: false, message: 'defaultTurnSeconds must be one of turnSecondsOptions.' };
  }
  if (!isIntIn(voteSeconds, MIN_SECONDS, MAX_SECONDS)) {
    return {
      ok: false,
      message: `voteSeconds must be a whole number from ${MIN_SECONDS} to ${MAX_SECONDS}.`,
    };
  }
  const added = parseWords(raw.addedWords, 'addedWords');
  if (!added.ok) return added;
  const removed = parseWords(raw.removedWords, 'removedWords');
  if (!removed.ok) return removed;
  if (added.words.some((word) => removed.words.includes(word))) {
    return { ok: false, message: 'A word cannot be both added and removed.' };
  }

  return {
    ok: true,
    config: {
      turnSecondsOptions: options,
      defaultTurnSeconds: defaultTurnSeconds as number,
      voteSeconds,
      addedWords: added.words,
      removedWords: removed.words,
    },
  };
}

export function parseSettings(
  raw: unknown,
  config: NoiTuConfig,
): ParseSettingsResult<NoiTuSettings> {
  const defaults: NoiTuSettings = { turnSeconds: config.defaultTurnSeconds };
  if (raw === undefined || raw === null) return { ok: true, settings: defaults };
  if (!isRecord(raw)) return { ok: false, message: 'Settings must be an object.' };
  if (raw.turnSeconds === undefined) return { ok: true, settings: defaults };
  if (!config.turnSecondsOptions.includes(raw.turnSeconds as number)) {
    return {
      ok: false,
      message: `turnSeconds must be one of ${config.turnSecondsOptions.join(', ')}.`,
    };
  }
  return { ok: true, settings: { turnSeconds: raw.turnSeconds as number } };
}
