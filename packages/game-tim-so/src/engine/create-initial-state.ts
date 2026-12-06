import { GameRuleError, type CreateInitialStateInput } from '@bgp/game-core';
import { MAX_PLAYERS, MIN_PLAYERS, TIM_SO_ENGINE_VERSION } from '../domain/config.js';
import type { TimSoConfig, TimSoSettings } from '../domain/game-config.js';
import type { TimSoState } from '../domain/state.js';
import { scatterNumbers } from '../random/setup-randomizer.js';

export function createInitialState(
  input: CreateInitialStateInput<TimSoConfig, TimSoSettings>,
): TimSoState {
  if (input.players.length < MIN_PLAYERS || input.players.length > MAX_PLAYERS) {
    throw new GameRuleError(
      'INVALID_PLAYER_COUNT',
      `Tìm Số needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`,
    );
  }
  const board = input.config.boards.find((candidate) => candidate.count === input.settings.count);
  if (!board) {
    throw new GameRuleError('INVALID_SETTINGS', `There is no board of ${input.settings.count}.`);
  }

  const playerIds = [...input.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.playerId);

  return {
    id: input.gameId,
    engineVersion: TIM_SO_ENGINE_VERSION,
    columns: board.columns,
    cells: scatterNumbers(input.seed, board.count),
    playerIds,
    owners: Array.from({ length: board.count }, () => null),
    lastClaim: null,
  };
}
