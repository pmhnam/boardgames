import { GameRuleError, type CreateInitialStateInput } from '@bgp/game-core';
import {
  CARO_ENGINE_VERSION,
  PLAYER_COUNT,
  type CaroConfig,
  type CaroSettings,
} from '../domain/config.js';
import type { CaroState } from '../domain/state.js';
import { pickStartingPlayer } from '../random/setup-randomizer.js';

export function createInitialState(
  input: CreateInitialStateInput<CaroConfig, CaroSettings>,
): CaroState {
  const { boardSize, winLength } = input.config;

  if (input.players.length !== PLAYER_COUNT) {
    throw new GameRuleError('INVALID_PLAYER_COUNT', `Caro needs exactly ${PLAYER_COUNT} players.`);
  }

  const playerIds = [...input.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.playerId);
  const startingPlayerId = pickStartingPlayer(input.seed, playerIds);

  return {
    id: input.gameId,
    engineVersion: CARO_ENGINE_VERSION,
    phase: 'PLAYING',
    size: boardSize,
    winLength,
    blockedEndsRule: input.settings.blockedEndsRule,
    playerIds,
    startingPlayerId,
    cells: Array.from({ length: boardSize * boardSize }, () => null),
    turn: { number: 1, activePlayerId: startingPlayerId },
    lastMove: null,
    winnerPlayerIds: [],
    winningLine: null,
    resignedPlayerId: null,
  };
}
