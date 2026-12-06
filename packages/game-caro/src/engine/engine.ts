import type {
  CreateInitialStateInput,
  GameActionContext,
  GameEngine,
  GameResult,
  GameStatus,
  GameValidationResult,
  GameViewer,
  ParseActionResult,
  ParseConfigResult,
  ParseSettingsResult,
} from '@bgp/game-core';
import type { CaroAction } from '../domain/actions.js';
import {
  CARO_ENGINE_VERSION,
  CARO_GAME_TYPE,
  DEFAULT_CARO_CONFIG,
  parseConfig,
  parseSettings,
  type CaroConfig,
  type CaroSettings,
} from '../domain/config.js';
import type { CaroState } from '../domain/state.js';
import { getPublicView, type CaroView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class CaroEngine implements GameEngine<CaroState, CaroAction, CaroConfig, CaroSettings> {
  readonly gameType = CARO_GAME_TYPE;
  readonly engineVersion = CARO_ENGINE_VERSION;

  readonly defaultConfig = DEFAULT_CARO_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<CaroConfig> {
    return parseConfig(raw);
  }

  /** Nothing in the config limits the choice, so it is not consulted. */
  parseSettings(raw: unknown, _config?: CaroConfig): ParseSettingsResult<CaroSettings> {
    return parseSettings(raw);
  }

  createInitialState(input: CreateInitialStateInput<CaroConfig, CaroSettings>): CaroState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<CaroAction> {
    return parseAction(raw);
  }

  validateAction(
    state: CaroState,
    action: CaroAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(state: CaroState, action: CaroAction, context: GameActionContext): CaroState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: CaroState): GameStatus {
    return state.phase === 'FINISHED' ? 'finished' : 'playing';
  }

  getCurrentPlayerIds(state: CaroState): string[] {
    return state.phase === 'PLAYING' ? [state.turn.activePlayerId] : [];
  }

  getResult(state: CaroState): GameResult | null {
    if (state.phase !== 'FINISHED') return null;
    return { winnerPlayerIds: [...state.winnerPlayerIds] };
  }

  getPublicView(state: CaroState, viewer: GameViewer): CaroView {
    return getPublicView(state, viewer);
  }
}
