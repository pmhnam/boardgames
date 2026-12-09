import { deepFreeze, seats } from '@bgp/game-core/testing';
import {
  DEFAULT_NOI_TU_CONFIG,
  NoiTuGame,
  type NoiTuAction,
  type NoiTuConfig,
  type NoiTuState,
} from '../../src/index.js';

export const P1 = 'p1';
export const P2 = 'p2';
export const P3 = 'p3';

export const engine = NoiTuGame.engine;

export const START = '2026-01-01T00:00:00.000Z';

/** `seconds` after the match started. */
export function at(seconds: number): string {
  return new Date(Date.parse(START) + seconds * 1000).toISOString();
}

export function context(playerId: string, seconds = 0, requestId = 'req') {
  return { actorPlayerId: playerId, requestId, now: at(seconds) };
}

export function newState(
  options: {
    players?: number;
    seed?: string;
    config?: NoiTuConfig;
    turnSeconds?: number;
  } = {},
): NoiTuState {
  const config = options.config ?? DEFAULT_NOI_TU_CONFIG;
  return deepFreeze(
    engine.createInitialState({
      gameId: 'g',
      players: seats(options.players ?? 3),
      seed: options.seed ?? 'seed',
      config,
      settings: { turnSeconds: options.turnSeconds ?? 20 },
      now: START,
    }),
  );
}

/**
 * A match set up, then put at a chain of the test's choosing with `speakerId` to say the next
 * word. Their turn started at `seconds`.
 */
export function stateAt(
  chain: string[],
  speakerId: string,
  options: { players?: number; config?: NoiTuConfig; seconds?: number } = {},
): NoiTuState {
  const base = newState(options);
  return deepFreeze({
    ...base,
    chain: chain.map((word) => ({ word, playerId: null, viaVote: false })),
    speakerId,
    turnDeadline: at((options.seconds ?? 0) + 20),
  });
}

export function play(
  state: NoiTuState,
  playerId: string,
  action: NoiTuAction,
  seconds = 0,
): NoiTuState {
  return deepFreeze(engine.applyAction(state, action, context(playerId, seconds)));
}

export function refusal(
  state: NoiTuState,
  playerId: string,
  action: NoiTuAction,
  seconds = 0,
): string | null {
  const result = engine.validateAction(state, action, context(playerId, seconds));
  return result.valid ? null : result.code;
}
