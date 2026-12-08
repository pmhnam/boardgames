import { deepFreeze, seats } from '@bgp/game-core/testing';
import { TimSoGame, type TimSoConfig, type TimSoState } from '../../src/index.js';

export const P1 = 'p1';
export const P2 = 'p2';
export const P3 = 'p3';

export const engine = TimSoGame.engine;

/** A sheet small enough to play out by hand in a test. */
export const SMALL_CONFIG: TimSoConfig = {
  boards: [
    { count: 6, columns: 3 },
    { count: 4, columns: 2 },
  ],
  defaultCount: 6,
  minCount: 2,
  maxCount: 3,
};

export function newState(
  options: { players?: number; count?: number; seed?: string; config?: TimSoConfig } = {},
): TimSoState {
  const config = options.config ?? SMALL_CONFIG;
  return deepFreeze(
    engine.createInitialState({
      gameId: 'g',
      players: seats(options.players ?? 2),
      seed: options.seed ?? 'seed',
      config,
      settings: { count: options.count ?? config.defaultCount },
    }),
  );
}

export function context(playerId: string, requestId = 'req') {
  return { actorPlayerId: playerId, requestId, now: '2000-01-01T00:00:00.000Z' };
}

/** Circles 1, 2, 3… in turn for the players named, starting from a fresh sheet. */
export function claimInOrder(state: TimSoState, playerIds: readonly string[]): TimSoState {
  let current = state;
  playerIds.forEach((playerId, index) => {
    current = deepFreeze(
      engine.applyAction(current, { type: 'CLAIM', number: index + 1 }, context(playerId)),
    );
  });
  return current;
}
