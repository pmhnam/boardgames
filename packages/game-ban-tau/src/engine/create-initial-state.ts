import { GameRuleError, type CreateInitialStateInput } from '@bgp/game-core';
import {
  BAN_TAU_ENGINE_VERSION,
  PLAYER_COUNT,
  type BanTauConfig,
  type BanTauSettings,
} from '../domain/config.js';
import type { BanTauState } from '../domain/state.js';
import { pickStartingPlayer } from '../random/setup-randomizer.js';

export function createInitialState(
  input: CreateInitialStateInput<BanTauConfig, BanTauSettings>,
): BanTauState {
  if (input.players.length !== PLAYER_COUNT) {
    throw new GameRuleError(
      'INVALID_PLAYER_COUNT',
      `Bắn Tàu needs exactly ${PLAYER_COUNT} players.`,
    );
  }

  const playerIds = [...input.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.playerId);
  const startingPlayerId = pickStartingPlayer(input.seed, playerIds);

  return {
    id: input.gameId,
    engineVersion: BAN_TAU_ENGINE_VERSION,
    phase: 'PLACING',
    boardSize: input.config.boardSize,
    fleet: [...input.config.fleet],
    hitShootsAgain: input.settings.hitShootsAgain,
    playerIds,
    startingPlayerId,
    fleets: playerIds.map(() => null),
    shots: playerIds.map(() => []),
    turn: { number: 1, activePlayerId: startingPlayerId },
    lastShot: null,
    winnerPlayerIds: [],
  };
}
