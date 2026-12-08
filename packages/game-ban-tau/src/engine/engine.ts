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
import type { BanTauAction } from '../domain/actions.js';
import {
  BAN_TAU_ENGINE_VERSION,
  BAN_TAU_GAME_TYPE,
  DEFAULT_BAN_TAU_CONFIG,
  parseConfig,
  parseSettings,
  type BanTauConfig,
  type BanTauSettings,
} from '../domain/config.js';
import type { BanTauState } from '../domain/state.js';
import { scoresOf } from '../scoring/score.js';
import { getPublicView, type BanTauView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class BanTauEngine implements GameEngine<
  BanTauState,
  BanTauAction,
  BanTauConfig,
  BanTauSettings
> {
  readonly gameType = BAN_TAU_GAME_TYPE;
  readonly engineVersion = BAN_TAU_ENGINE_VERSION;

  readonly defaultConfig = DEFAULT_BAN_TAU_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<BanTauConfig> {
    return parseConfig(raw);
  }

  /** Nothing in the config limits the choice, so it is not consulted. */
  parseSettings(raw: unknown, _config?: BanTauConfig): ParseSettingsResult<BanTauSettings> {
    return parseSettings(raw);
  }

  createInitialState(input: CreateInitialStateInput<BanTauConfig, BanTauSettings>): BanTauState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<BanTauAction> {
    return parseAction(raw);
  }

  validateAction(
    state: BanTauState,
    action: BanTauAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(state: BanTauState, action: BanTauAction, context: GameActionContext): BanTauState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: BanTauState): GameStatus {
    return state.phase === 'FINISHED' ? 'finished' : 'playing';
  }

  /** While fleets are being hidden, everyone who has not yet; then whoever is firing. */
  getCurrentPlayerIds(state: BanTauState): string[] {
    if (state.phase === 'PLACING') {
      return state.playerIds.filter((_, seat) => state.fleets[seat] === null);
    }
    return state.phase === 'FIRING' ? [state.turn.activePlayerId] : [];
  }

  getResult(state: BanTauState): GameResult | null {
    if (state.phase !== 'FINISHED') return null;
    const scores = scoresOf(state);
    return {
      winnerPlayerIds: [...state.winnerPlayerIds],
      scores: Object.fromEntries(
        state.playerIds.map((playerId, seat) => [playerId, scores[seat] ?? 0]),
      ),
    };
  }

  getPublicView(state: BanTauState, viewer: GameViewer): BanTauView {
    return getPublicView(state, viewer);
  }
}
