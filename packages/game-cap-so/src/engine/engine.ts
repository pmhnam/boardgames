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
import type { CapSoAction } from '../domain/actions.js';
import { CAP_SO_ENGINE_VERSION, CAP_SO_GAME_TYPE } from '../domain/config.js';
import {
  DEFAULT_CAP_SO_CONFIG,
  parseConfig,
  parseSettings,
  type CapSoConfig,
  type CapSoSettings,
} from '../domain/game-config.js';
import type { CapSoState } from '../domain/state.js';
import { getPublicView, type CapSoView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class CapSoEngine implements GameEngine<
  CapSoState,
  CapSoAction,
  CapSoConfig,
  CapSoSettings
> {
  readonly gameType = CAP_SO_GAME_TYPE;
  readonly engineVersion = CAP_SO_ENGINE_VERSION;
  readonly defaultConfig = DEFAULT_CAP_SO_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<CapSoConfig> {
    return parseConfig(raw);
  }

  parseSettings(raw: unknown, config: CapSoConfig): ParseSettingsResult<CapSoSettings> {
    return parseSettings(raw, config);
  }

  createInitialState(input: CreateInitialStateInput<CapSoConfig, CapSoSettings>): CapSoState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<CapSoAction> {
    return parseAction(raw);
  }

  validateAction(
    state: CapSoState,
    action: CapSoAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(state: CapSoState, action: CapSoAction, context: GameActionContext): CapSoState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: CapSoState): GameStatus {
    return state.phase === 'FINISHED' ? 'finished' : 'playing';
  }

  getCurrentPlayerIds(state: CapSoState): string[] {
    return state.phase === 'PLAYING' ? [state.activePlayerId] : [];
  }

  getResult(state: CapSoState): GameResult | null {
    if (state.phase !== 'FINISHED') return null;
    const scores: Record<string, number> = {};
    for (const playerId of state.playerIds) scores[playerId] = state.scores[playerId] ?? 0;
    return { winnerPlayerIds: [...state.winnerPlayerIds], scores };
  }

  getPublicView(state: CapSoState, viewer: GameViewer): CapSoView {
    return getPublicView(state, viewer);
  }
}
