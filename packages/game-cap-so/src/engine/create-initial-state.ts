import { GameRuleError, type CreateInitialStateInput } from '@bgp/game-core';
import { CAP_SO_ENGINE_VERSION, MAX_PLAYERS, MIN_PLAYERS } from '../domain/config.js';
import type { CapSoConfig, CapSoSettings } from '../domain/game-config.js';
import type { CapSoState } from '../domain/state.js';
import { randomizeSetup } from '../random/setup-randomizer.js';
import { isFinished } from '../rules/outcome.rules.js';

export function createInitialState(
  input: CreateInitialStateInput<CapSoConfig, CapSoSettings>,
): CapSoState {
  const { columns, initialCount, digits, addRows } = input.config;
  if (input.players.length < MIN_PLAYERS || input.players.length > MAX_PLAYERS) {
    throw new GameRuleError(
      'INVALID_PLAYER_COUNT',
      `Cặp Số needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`,
    );
  }

  const playerIds = [...input.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.playerId);
  const setup = randomizeSetup({ seed: input.seed, count: initialCount, digits, playerIds });
  const addsLeft = input.settings.adds;

  return {
    id: input.gameId,
    engineVersion: CAP_SO_ENGINE_VERSION,
    // A board that can never be played (nothing pairs, no adds) ends before anyone moves.
    phase: isFinished(setup.numbers, columns, addsLeft) ? 'FINISHED' : 'PLAYING',
    columns,
    cells: setup.numbers,
    playerIds,
    scores: Object.fromEntries(playerIds.map((playerId) => [playerId, 0])),
    activePlayerId: setup.startingPlayerId,
    digits: [...digits],
    addRows,
    seed: input.seed,
    addsLeft,
    lastMove: null,
    moveCount: 0,
    winnerPlayerIds: isFinished(setup.numbers, columns, addsLeft) ? [...playerIds] : [],
  };
}
