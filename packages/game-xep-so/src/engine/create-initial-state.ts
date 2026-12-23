import type { CreateInitialStateInput } from '@bgp/game-core';
import type { XepSoConfig, XepSoSettings } from '../domain/game-config.js';
import type { XepSoState } from '../domain/state.js';
import { randomizeSetup } from '../random/setup-randomizer.js';
import { addMs } from '../rules/turn.rules.js';

/** Only for engine tests that leave the start time out: the platform always gives one. */
const EPOCH = '1970-01-01T00:00:00.000Z';

export function createInitialState(
  input: CreateInitialStateInput<XepSoConfig, XepSoSettings>,
): XepSoState {
  const { config, settings } = input;
  const playerIds = [...input.players].sort((a, b) => a.seat - b.seat).map((p) => p.playerId);
  const setup = randomizeSetup({
    seed: input.seed,
    playerCount: playerIds.length,
    rackSize: config.rackSize,
    tiles: { maxValue: config.maxValue, copies: config.copies, wilds: config.wilds },
  });
  const turnMs = settings.turnSeconds === 0 ? null : settings.turnSeconds * 1000;
  return {
    playerIds,
    racks: Object.fromEntries(playerIds.map((id, seat) => [id, setup.racks[seat] as string[]])),
    openedIds: [],
    table: [],
    pool: setup.pool,
    activePlayerId: playerIds[setup.startingPlayerIndex] as string,
    turnNumber: 1,
    turnDeadline: turnMs === null ? null : addMs(input.now ?? EPOCH, turnMs),
    passes: 0,
    lastMove: null,
    ending: null,
    rules: {
      maxValue: config.maxValue,
      openingPoints: settings.openingPoints,
      wildPenalty: config.wildPenalty,
      turnMs,
    },
  };
}
