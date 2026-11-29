import { GameRuleError, type CreateInitialStateInput } from '@bgp/game-core';
import { CREW_TRICKS_ENGINE_VERSION, MAX_PLAYERS, MIN_PLAYERS } from '../domain/config.js';
import { CrewTricksRuleCodes } from '../domain/errors.js';
import type { CrewTricksConfig, CrewTricksSettings } from '../domain/game-config.js';
import type { CrewTricksState, PlayerState } from '../domain/state.js';
import { randomizeSetup } from '../random/setup-randomizer.js';
import { cloneState } from '../rules/players.js';

export function createInitialState(
  input: CreateInitialStateInput<CrewTricksConfig, CrewTricksSettings>,
): CrewTricksState {
  const { config, settings } = input;
  const playerCount = input.players.length;
  if (playerCount < MIN_PLAYERS || playerCount > MAX_PLAYERS) {
    throw new GameRuleError(
      CrewTricksRuleCodes.InvalidPlayerCount,
      `This game seats ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`,
    );
  }

  const mission =
    config.missions.find((candidate) => candidate.id === settings.missionId) ?? config.missions[0];
  if (!mission) throw new Error('The config has no missions.');

  const seatOrder = [...input.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => player.playerId);
  const setup = randomizeSetup(input.seed, config, playerCount, mission.difficulty);

  const players: Record<string, PlayerState> = {};
  seatOrder.forEach((playerId, index) => {
    players[playerId] = { hand: setup.hands[index] ?? [], taskIds: [], signal: null };
  });

  // The whole deck is dealt, so somebody holds the highest trump.
  const captainId =
    seatOrder.find((playerId) =>
      players[playerId]?.hand.some((cardId) => {
        const card = setup.cards[cardId];
        return card?.suit === config.trump.id && card.rank === config.trump.maxRank;
      }),
    ) ?? seatOrder[0];
  if (captainId === undefined) throw new Error('No seats.');

  const state: CrewTricksState = {
    id: input.gameId,
    engineVersion: CREW_TRICKS_ENGINE_VERSION,
    phase: 'DRAFT',
    setup: {
      suits: cloneState(config.suits),
      trump: { ...config.trump },
      missionId: mission.id,
      difficulty: mission.difficulty,
      tasks: cloneState(setup.tasks),
      trickCount: Math.min(...setup.hands.map((hand) => hand.length)),
    },
    cards: setup.cards,
    seatOrder,
    players,
    captainId,
    draft: { pool: setup.tasks.map((task) => task.id), playerId: captainId },
    trick: { leaderId: captainId, plays: [] },
    tricks: [],
    outcome: null,
  };
  return state;
}
