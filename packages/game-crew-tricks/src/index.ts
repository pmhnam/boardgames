import type { GameDefinition, GameModule } from '@bgp/game-core';
import { CrewTricksBot } from './bot/bot.js';
import { CREW_TRICKS_GAME_TYPE, MAX_PLAYERS, MIN_PLAYERS } from './domain/config.js';
import { CrewTricksEngine } from './engine/engine.js';

export const CrewTricksDefinition: GameDefinition = {
  gameType: CREW_TRICKS_GAME_TYPE,
  displayName: 'Ăn Ý',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  supportsBots: true,
  supportsSpectators: true,
};

export const CrewTricksGame: GameModule<CrewTricksEngine> = {
  definition: CrewTricksDefinition,
  engine: new CrewTricksEngine(),
  bot: CrewTricksBot,
};

export { CrewTricksBot, CrewTricksEngine };
export { CREW_TRICKS_GAME_TYPE, MAX_PLAYERS, MIN_PLAYERS } from './domain/config.js';
export { CrewTricksRuleCodes } from './domain/errors.js';
export type { CrewTricksAction, CrewTricksActionType } from './domain/actions.js';
export type { Card, SuitConfig } from './domain/cards.js';
export type {
  CrewTricksConfig,
  CrewTricksSettings,
  CrewTricksSetup,
  MissionConfig,
} from './domain/game-config.js';
export type {
  CompletedTrick,
  CrewTricksPhase,
  CrewTricksState,
  DraftState,
  OpenTrick,
  Outcome,
  PlayerState,
  Signal,
  SignalKind,
  TrickPlay,
} from './domain/state.js';
export type {
  CountComparison,
  Rival,
  TaskCondition,
  TaskConditionType,
  TaskDef,
  TaskFailure,
  TaskStatus,
  TrickPosition,
} from './domain/tasks.js';
export type { LegalMoves, Prompt } from './rules/legal-moves.js';
export type {
  CardView,
  CrewTricksView,
  MyView,
  OutcomeView,
  PlayerView,
  SignalView,
  TaskView,
  TrickPlayView,
  TrickView,
} from './visibility/public-view.js';
