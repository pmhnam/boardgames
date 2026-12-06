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
import type { TimSoAction } from '../domain/actions.js';
import { TIM_SO_ENGINE_VERSION, TIM_SO_GAME_TYPE } from '../domain/config.js';
import {
  DEFAULT_TIM_SO_CONFIG,
  parseConfig,
  parseSettings,
  type TimSoConfig,
  type TimSoSettings,
} from '../domain/game-config.js';
import type { TimSoState } from '../domain/state.js';
import { isFinished, winnersOf } from '../rules/outcome.rules.js';
import { countClaims } from '../scoring/score.js';
import { getPublicView, type TimSoView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class TimSoEngine implements GameEngine<
  TimSoState,
  TimSoAction,
  TimSoConfig,
  TimSoSettings
> {
  readonly gameType = TIM_SO_GAME_TYPE;
  readonly engineVersion = TIM_SO_ENGINE_VERSION;
  readonly defaultConfig = DEFAULT_TIM_SO_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<TimSoConfig> {
    return parseConfig(raw);
  }

  parseSettings(raw: unknown, config: TimSoConfig): ParseSettingsResult<TimSoSettings> {
    return parseSettings(raw, config);
  }

  createInitialState(input: CreateInitialStateInput<TimSoConfig, TimSoSettings>): TimSoState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<TimSoAction> {
    return parseAction(raw);
  }

  validateAction(
    state: TimSoState,
    action: TimSoAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(state: TimSoState, action: TimSoAction, context: GameActionContext): TimSoState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: TimSoState): GameStatus {
    return isFinished(state.owners) ? 'finished' : 'playing';
  }

  /** A race: everyone is to move for as long as there is a number left to find. */
  getCurrentPlayerIds(state: TimSoState): string[] {
    return isFinished(state.owners) ? [] : [...state.playerIds];
  }

  getResult(state: TimSoState): GameResult | null {
    if (!isFinished(state.owners)) return null;
    return {
      winnerPlayerIds: winnersOf(state.playerIds, state.owners),
      scores: countClaims(state.playerIds, state.owners),
    };
  }

  getPublicView(state: TimSoState, viewer: GameViewer): TimSoView {
    return getPublicView(state, viewer);
  }
}
