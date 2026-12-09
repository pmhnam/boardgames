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
import type { NoiTuAction } from '../domain/actions.js';
import { NOI_TU_ENGINE_VERSION, NOI_TU_GAME_TYPE } from '../domain/config.js';
import {
  DEFAULT_NOI_TU_CONFIG,
  parseConfig,
  parseSettings,
  type NoiTuConfig,
  type NoiTuSettings,
} from '../domain/game-config.js';
import type { NoiTuState } from '../domain/state.js';
import { dueAt } from '../rules/turn.rules.js';
import { pendingVoterIds } from '../rules/vote.rules.js';
import { getPublicView, type NoiTuView } from '../visibility/public-view.js';
import { applyAction } from './apply-action.js';
import { createInitialState } from './create-initial-state.js';
import { parseAction } from './parse-action.js';
import { validateAction } from './validate-action.js';

export class NoiTuEngine implements GameEngine<
  NoiTuState,
  NoiTuAction,
  NoiTuConfig,
  NoiTuSettings
> {
  readonly gameType = NOI_TU_GAME_TYPE;
  readonly engineVersion = NOI_TU_ENGINE_VERSION;
  readonly defaultConfig = DEFAULT_NOI_TU_CONFIG;

  parseConfig(raw: unknown): ParseConfigResult<NoiTuConfig> {
    return parseConfig(raw);
  }

  parseSettings(raw: unknown, config: NoiTuConfig): ParseSettingsResult<NoiTuSettings> {
    return parseSettings(raw, config);
  }

  createInitialState(input: CreateInitialStateInput<NoiTuConfig, NoiTuSettings>): NoiTuState {
    return createInitialState(input);
  }

  parseAction(raw: unknown): ParseActionResult<NoiTuAction> {
    return parseAction(raw);
  }

  validateAction(
    state: NoiTuState,
    action: NoiTuAction,
    context: GameActionContext,
  ): GameValidationResult {
    return validateAction(state, action, context);
  }

  applyAction(state: NoiTuState, action: NoiTuAction, context: GameActionContext): NoiTuState {
    return applyAction(state, action, context);
  }

  getGameStatus(state: NoiTuState): GameStatus {
    return state.speakerId === null ? 'finished' : 'playing';
  }

  /** The speaker, or while a word is put to the vote, those who have yet to vote. */
  getCurrentPlayerIds(state: NoiTuState): string[] {
    if (state.speakerId === null) return [];
    return state.vote ? pendingVoterIds(state.vote) : [state.speakerId];
  }

  /** The turn's clock, or the vote's while one is open. */
  getDeadline(state: NoiTuState): GameDeadline<NoiTuAction> | null {
    if (state.speakerId === null) return null;
    const playerId = this.getCurrentPlayerIds(state)[0] ?? state.speakerId;
    return { at: dueAt(state), playerId, action: { type: 'TIMEOUT' } };
  }

  getResult(state: NoiTuState): GameResult | null {
    if (state.speakerId === null) {
      const scores: Record<string, number> = {};
      for (const playerId of state.playerIds) {
        scores[playerId] = state.chain.filter((link) => link.playerId === playerId).length;
      }
      return { winnerPlayerIds: state.winnerId ? [state.winnerId] : [], scores };
    }
    return null;
  }

  getPublicView(state: NoiTuState, viewer: GameViewer): NoiTuView {
    return getPublicView(state, viewer);
  }
}
