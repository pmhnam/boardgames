import type {
  CreateInitialStateInput,
  GameActionContext,
  GameEngine,
  GameResult,
  GameStatus,
  GameValidationResult,
  GameViewer,
} from '@bgp/game-core';
import type { CrewTricksAction } from '../domain/actions.js';
import { CREW_TRICKS_ENGINE_VERSION, CREW_TRICKS_GAME_TYPE } from '../domain/config.js';
import {
  DEFAULT_CREW_TRICKS_CONFIG,
  parseConfig,
  parseSettings,
  type CrewTricksConfig,
  type CrewTricksSettings,
} from '../domain/game-config.js';
import type { CrewTricksState } from '../domain/state.js';
import { getOwingPlayerId } from '../rules/players.js';
import { getPublicView, type CrewTricksView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class CrewTricksEngine implements GameEngine<
  CrewTricksState,
  CrewTricksAction,
  CrewTricksConfig,
  CrewTricksSettings
> {
  readonly gameType = CREW_TRICKS_GAME_TYPE;
  readonly engineVersion = CREW_TRICKS_ENGINE_VERSION;

  readonly defaultConfig = DEFAULT_CREW_TRICKS_CONFIG;

  parseConfig(raw: unknown) {
    return parseConfig(raw);
  }

  parseSettings(raw: unknown, config: CrewTricksConfig) {
    return parseSettings(raw, config);
  }

  createInitialState(
    input: CreateInitialStateInput<CrewTricksConfig, CrewTricksSettings>,
  ): CrewTricksState {
    return createInitialState(input);
  }

  parseAction(raw: unknown) {
    return parseAction(raw);
  }

  validateAction(
    state: CrewTricksState,
    action: CrewTricksAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(
    state: CrewTricksState,
    action: CrewTricksAction,
    context: GameActionContext,
  ): CrewTricksState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: CrewTricksState): GameStatus {
    return state.phase === 'FINISHED' ? 'finished' : 'playing';
  }

  /** One player at a time. A signal is never owed, so it puts nobody on this list. */
  getCurrentPlayerIds(state: CrewTricksState): string[] {
    const playerId = getOwingPlayerId(state);
    return playerId === null ? [] : [playerId];
  }

  /** The team wins or loses as one: everyone is a winner, or nobody is. */
  getResult(state: CrewTricksState): GameResult | null {
    if (state.phase !== 'FINISHED' || !state.outcome) return null;
    return { winnerPlayerIds: state.outcome.result === 'WON' ? [...state.seatOrder] : [] };
  }

  getPublicView(state: CrewTricksState, viewer: GameViewer): CrewTricksView {
    return getPublicView(state, viewer);
  }
}
