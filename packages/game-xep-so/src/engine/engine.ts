import type {
  CreateInitialStateInput,
  GameActionContext,
  GameDeadline,
  GameEngine,
  GameResult,
  GameStatus,
  GameValidationResult,
  GameViewer,
  ParseActionResult,
  ParseConfigResult,
  ParseSettingsResult,
} from '@bgp/game-core';
import type { XepSoAction } from '../domain/actions.js';
import { XEP_SO_ENGINE_VERSION, XEP_SO_GAME_TYPE } from '../domain/config.js';
import {
  DEFAULT_XEP_SO_CONFIG,
  parseConfig,
  parseSettings,
  type XepSoConfig,
  type XepSoSettings,
} from '../domain/game-config.js';
import type { XepSoState } from '../domain/state.js';
import { finalScores, winnerIds } from '../scoring/score.js';
import { getPublicView, type XepSoView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class XepSoEngine implements GameEngine<
  XepSoState,
  XepSoAction,
  XepSoConfig,
  XepSoSettings
> {
  readonly gameType = XEP_SO_GAME_TYPE;
  readonly engineVersion = XEP_SO_ENGINE_VERSION;
  readonly defaultConfig = DEFAULT_XEP_SO_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<XepSoConfig> {
    return parseConfig(raw);
  }

  parseSettings(raw: unknown, config: XepSoConfig): ParseSettingsResult<XepSoSettings> {
    return parseSettings(raw, config);
  }

  createInitialState(input: CreateInitialStateInput<XepSoConfig, XepSoSettings>): XepSoState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<XepSoAction> {
    return parseAction(raw);
  }

  validateAction(
    state: XepSoState,
    action: XepSoAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(state: XepSoState, action: XepSoAction, context: GameActionContext): XepSoState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: XepSoState): GameStatus {
    return state.ending === null ? 'playing' : 'finished';
  }

  getCurrentPlayerIds(state: XepSoState): string[] {
    return state.ending === null ? [state.activePlayerId] : [];
  }

  getDeadline(state: XepSoState): GameDeadline<XepSoAction> | null {
    if (state.ending !== null || state.turnDeadline === null) return null;
    return {
      at: state.turnDeadline,
      playerId: state.activePlayerId,
      action: { type: 'TIMEOUT' },
    };
  }

  getResult(state: XepSoState): GameResult | null {
    if (state.ending === null) return null;
    return { winnerPlayerIds: winnerIds(state), scores: finalScores(state) };
  }

  getPublicView(state: XepSoState, viewer: GameViewer): XepSoView {
    return getPublicView(state, viewer);
  }
}
