import { GameRuleError, type CreateInitialStateInput } from '@bgp/game-core';
import { quanIndexOf, ringSize } from '../domain/board.js';
import {
  O_AN_QUAN_ENGINE_VERSION,
  PLAYER_COUNT,
  type OAnQuanConfig,
  type OAnQuanSettings,
} from '../domain/config.js';
import type { OAnQuanState } from '../domain/state.js';
import { pickStartingPlayer } from '../random/setup-randomizer.js';

export function createInitialState(
  input: CreateInitialStateInput<OAnQuanConfig, OAnQuanSettings>,
): OAnQuanState {
  const { cellsPerSide, danPerCell, quanValue, quanNonMinDan, maxTurns } = input.config;

  if (input.players.length !== PLAYER_COUNT) {
    throw new GameRuleError(
      'INVALID_PLAYER_COUNT',
      `Ô Ăn Quan needs exactly ${PLAYER_COUNT} players.`,
    );
  }

  const playerIds = [...input.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.playerId);
  const startingPlayerId = pickStartingPlayer(input.seed, playerIds);

  return {
    id: input.gameId,
    engineVersion: O_AN_QUAN_ENGINE_VERSION,
    phase: 'PLAYING',
    cellsPerSide,
    quanValue,
    quanNonMinDan,
    quanNonRule: input.settings.quanNonRule,
    maxTurns,
    playerIds,
    startingPlayerId,
    pits: Array.from({ length: ringSize(cellsPerSide) }, (_, pit) =>
      quanIndexOf(cellsPerSide, pit) === -1 ? danPerCell : 0,
    ),
    quan: [true, true],
    capturedDan: [0, 0],
    capturedQuan: [0, 0],
    borrowed: [0, 0],
    turn: { number: 1, activePlayerId: startingPlayerId },
    lastMove: null,
    winnerPlayerIds: [],
    endReason: null,
  };
}
