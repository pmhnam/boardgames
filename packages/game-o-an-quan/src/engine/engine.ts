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
import type { OAnQuanAction } from '../domain/actions.js';
import {
  DEFAULT_O_AN_QUAN_CONFIG,
  O_AN_QUAN_ENGINE_VERSION,
  O_AN_QUAN_GAME_TYPE,
  parseConfig,
  parseSettings,
  type OAnQuanConfig,
  type OAnQuanSettings,
} from '../domain/config.js';
import type { OAnQuanState } from '../domain/state.js';
import { scoresOf } from '../scoring/score.js';
import { getPublicView, type OAnQuanView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class OAnQuanEngine implements GameEngine<
  OAnQuanState,
  OAnQuanAction,
  OAnQuanConfig,
  OAnQuanSettings
> {
  readonly gameType = O_AN_QUAN_GAME_TYPE;
  readonly engineVersion = O_AN_QUAN_ENGINE_VERSION;

  readonly defaultConfig = DEFAULT_O_AN_QUAN_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<OAnQuanConfig> {
    return parseConfig(raw);
  }

  /** Nothing in the config limits the choice, so it is not consulted. */
  parseSettings(raw: unknown, _config?: OAnQuanConfig): ParseSettingsResult<OAnQuanSettings> {
    return parseSettings(raw);
  }

  createInitialState(input: CreateInitialStateInput<OAnQuanConfig, OAnQuanSettings>): OAnQuanState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<OAnQuanAction> {
    return parseAction(raw);
  }

  validateAction(
    state: OAnQuanState,
    action: OAnQuanAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(
    state: OAnQuanState,
    action: OAnQuanAction,
    context: GameActionContext,
  ): OAnQuanState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: OAnQuanState): GameStatus {
    return state.phase === 'FINISHED' ? 'finished' : 'playing';
  }

  getCurrentPlayerIds(state: OAnQuanState): string[] {
    return state.phase === 'PLAYING' ? [state.turn.activePlayerId] : [];
  }

  getResult(state: OAnQuanState): GameResult | null {
    if (state.phase !== 'FINISHED') return null;
    const scores = scoresOf(state.quanValue, state);
    return {
      winnerPlayerIds: [...state.winnerPlayerIds],
      scores: Object.fromEntries(
        state.playerIds.map((playerId, seat) => [playerId, scores[seat] ?? 0]),
      ),
    };
  }

  getPublicView(state: OAnQuanState, viewer: GameViewer): OAnQuanView {
    return getPublicView(state, viewer);
  }
}
