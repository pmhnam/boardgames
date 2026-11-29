import { expect } from 'vitest';
import { deepFreeze, seats } from '@bgp/game-core/testing';
import type { CrewTricksAction } from '../../src/domain/actions.js';
import { buildDeck, type CrewTricksConfig } from '../../src/domain/game-config.js';
import type { CrewTricksState, PlayerState } from '../../src/domain/state.js';
import type { TaskCondition, TaskDef } from '../../src/domain/tasks.js';
import { CrewTricksGame } from '../../src/index.js';

export const engine = CrewTricksGame.engine;
export const gameConfig = engine.defaultConfig;

export const SPECTATOR = { type: 'spectator' } as const;

export function asPlayer(playerId: string) {
  return { type: 'player', playerId } as const;
}

export function context(actorPlayerId: string) {
  return { actorPlayerId, requestId: 'req', now: '2000-01-01T00:00:00.000Z' };
}

/** A fresh match of the default config, still in its draft. */
export function newGame(
  playerCount: number,
  seed = 'seed',
  missionId?: string,
  config: CrewTricksConfig = gameConfig,
): CrewTricksState {
  const settings = engine.parseSettings(missionId ? { missionId } : undefined, config);
  if (!settings.ok) throw new Error(settings.message);
  return deepFreeze(
    engine.createInitialState({
      gameId: 'test-game',
      players: seats(playerCount),
      seed,
      config,
      settings: settings.settings,
    }),
  );
}

const DECK = buildDeck(gameConfig);

/** The id of a card written as "sun-3". */
export function id(spec: string): string {
  const index = DECK.findIndex((card) => `${card.suit}-${card.rank}` === spec);
  if (index < 0) throw new Error(`No such card: ${spec}`);
  return `c${index}`;
}

export function task(taskId: string, condition: TaskCondition, difficulty = 1): TaskDef {
  return { id: taskId, difficulty, condition };
}

/** One card on a trick: who played it, and which. */
export type PlaySpec = [playerId: string, card: string];

export interface TableOptions {
  /** One hand per seat, cards written as "sun-3". Seats are p1, p2, ... */
  hands: string[][];
  /** The tasks each player holds. */
  tasks?: Record<string, TaskDef[]>;
  /** Tasks nobody has taken: giving any puts the match in its draft. */
  pool?: TaskDef[];
  /** Whose turn it is to take a task. Defaults to the captain. */
  drafter?: string;
  captain?: string;
  /** Who leads the trick on the table. Defaults to the captain. */
  leader?: string;
  /** Cards already on the trick. */
  plays?: PlaySpec[];
  /** Tricks already finished, oldest first. */
  tricks?: { winner: string; plays: PlaySpec[] }[];
  /** Defaults to the tricks finished plus the smallest hand. */
  trickCount?: number;
}

const toPlays = (plays: PlaySpec[]) =>
  plays.map(([playerId, card]) => ({ playerId, cardId: id(card) }));

/** A hand-built position, for testing one rule without playing up to it. */
export function table(options: TableOptions): CrewTricksState {
  const seatOrder = options.hands.map((_, index) => `p${index + 1}`);
  const captainId = options.captain ?? 'p1';
  const held = options.tasks ?? {};
  const pool = options.pool ?? [];
  const tricks = options.tricks ?? [];

  const players: Record<string, PlayerState> = {};
  seatOrder.forEach((playerId, index) => {
    players[playerId] = {
      hand: (options.hands[index] ?? []).map(id),
      taskIds: (held[playerId] ?? []).map((entry) => entry.id),
      signal: null,
    };
  });

  const cards: CrewTricksState['cards'] = {};
  DECK.forEach((card, index) => {
    cards[`c${index}`] = { ...card };
  });

  const smallest = Math.min(...options.hands.map((hand) => hand.length));
  return deepFreeze({
    id: 'test-game',
    engineVersion: engine.engineVersion,
    phase: pool.length > 0 ? 'DRAFT' : 'PLAYING',
    setup: {
      suits: gameConfig.suits,
      trump: gameConfig.trump,
      missionId: 'm01',
      difficulty: 1,
      tasks: [...seatOrder.flatMap((playerId) => held[playerId] ?? []), ...pool],
      trickCount: options.trickCount ?? tricks.length + smallest + (options.plays?.length ? 1 : 0),
    },
    cards,
    seatOrder,
    players,
    captainId,
    draft:
      pool.length > 0
        ? { pool: pool.map((entry) => entry.id), playerId: options.drafter ?? captainId }
        : null,
    trick: { leaderId: options.leader ?? captainId, plays: toPlays(options.plays ?? []) },
    tricks: tricks.map((trick) => ({
      leaderId: trick.plays[0]?.[0] ?? captainId,
      winnerId: trick.winner,
      plays: toPlays(trick.plays),
    })),
    outcome: null,
  } satisfies CrewTricksState);
}

export const take = (taskId: string): CrewTricksAction => ({ type: 'TAKE_TASK', taskId });
export const play = (card: string): CrewTricksAction => ({ type: 'PLAY_CARD', cardId: id(card) });
export const signal = (card: string): CrewTricksAction => ({ type: 'SIGNAL', cardId: id(card) });

export function validate(state: CrewTricksState, playerId: string, action: CrewTricksAction) {
  return engine.validateAction(state, action, context(playerId));
}

export function apply(
  state: CrewTricksState,
  playerId: string,
  action: CrewTricksAction,
): CrewTricksState {
  return deepFreeze(engine.applyAction(state, action, context(playerId)));
}

/** Plays cards one after another, each by the player named. */
export function playAll(state: CrewTricksState, plays: PlaySpec[]): CrewTricksState {
  return plays.reduce((current, [playerId, card]) => apply(current, playerId, play(card)), state);
}

export function expectRejected(
  state: CrewTricksState,
  playerId: string,
  action: CrewTricksAction,
  code: string,
) {
  expect(validate(state, playerId, action)).toMatchObject({ valid: false, code });
  expect(() => engine.applyAction(state, action, context(playerId))).toThrow();
}
