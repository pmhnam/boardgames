import { deepFreeze, seats } from '@bgp/game-core/testing';
import {
  DEFAULT_XEP_SO_CONFIG,
  XepSoGame,
  type XepSoAction,
  type XepSoConfig,
  type XepSoState,
} from '../../src/index.js';
import { allTiles, tileOf, type Tile } from '../../src/domain/tiles.js';

export const P1 = 'p1';
export const P2 = 'p2';
export const P3 = 'p3';

export const engine = XepSoGame.engine;
export const START = '2026-01-01T00:00:00.000Z';

/** `seconds` after the match started. */
export function at(seconds: number): string {
  return new Date(Date.parse(START) + seconds * 1000).toISOString();
}

export function context(playerId: string, seconds = 0) {
  return { actorPlayerId: playerId, requestId: 'req', now: at(seconds) };
}

const SUIT_LETTERS: Record<string, string> = { s: 'sun', l: 'leaf', w: 'wave', p: 'plum' };

/** Tile ids from shorthand: "s7" is the first 7 of suns, "s7b" the second, "*" and "*b" wilds. */
export function ids(spec: string): string[] {
  return spec
    .split(' ')
    .filter(Boolean)
    .map((word) => {
      const copy = word.endsWith('b') ? 2 : 1;
      const body = word.replace(/b$/, '');
      if (body === '*') return `wild-${copy}`;
      return `${SUIT_LETTERS[body[0] as string]}-${body.slice(1)}-${copy}`;
    });
}

export function tiles(spec: string): Tile[] {
  return ids(spec).map(tileOf);
}

export function newState(
  options: {
    players?: number;
    seed?: string;
    config?: XepSoConfig;
    turnSeconds?: number;
    openingPoints?: number;
  } = {},
): XepSoState {
  return deepFreeze(
    engine.createInitialState({
      gameId: 'g',
      players: seats(options.players ?? 2),
      seed: options.seed ?? 'seed',
      config: options.config ?? DEFAULT_XEP_SO_CONFIG,
      settings: {
        openingPoints: options.openingPoints ?? 30,
        turnSeconds: options.turnSeconds ?? 120,
      },
      now: START,
    }),
  );
}

/** A match of the test's making, p1 to move. Seats come from the racks given. */
export function stateWith(options: {
  /** One rack per seat, in shorthand. */
  racks: string[];
  table?: string[];
  /** Defaults to everyone. */
  opened?: string[];
  /** Defaults to every tile that is nowhere else. */
  pool?: string;
  passes?: number;
  openingPoints?: number;
}): XepSoState {
  const base = newState({
    players: options.racks.length,
    openingPoints: options.openingPoints ?? 30,
  });
  const table = (options.table ?? []).map(ids);
  const racks = options.racks.map(ids);
  const placed = new Set([...table.flat(), ...racks.flat()]);
  const rest = allTiles(DEFAULT_XEP_SO_CONFIG)
    .map((tile) => tile.id)
    .filter((id) => !placed.has(id));
  return deepFreeze({
    ...base,
    racks: Object.fromEntries(base.playerIds.map((id, seat) => [id, racks[seat] as string[]])),
    table,
    pool: options.pool === undefined ? rest : ids(options.pool),
    openedIds: options.opened ?? base.playerIds,
    activePlayerId: P1,
    passes: options.passes ?? 0,
  });
}

export function play(...table: string[]): XepSoAction {
  return { type: 'PLAY', table: table.map(ids) };
}

export function act(
  state: XepSoState,
  playerId: string,
  action: XepSoAction,
  seconds = 0,
): XepSoState {
  return deepFreeze(engine.applyAction(state, action, context(playerId, seconds)));
}

export function refusal(
  state: XepSoState,
  playerId: string,
  action: XepSoAction,
  seconds = 0,
): string | null {
  const result = engine.validateAction(state, action, context(playerId, seconds));
  return result.valid ? null : result.code;
}
