import type { GameDefinition, GameModule } from '@bgp/game-core';
import { NoiTuBot } from './bot/bot.js';
import { MAX_PLAYERS, MIN_PLAYERS, NOI_TU_GAME_TYPE } from './domain/config.js';
import { NoiTuEngine } from './engine/engine.js';

export const NoiTuDefinition: GameDefinition = {
  gameType: NOI_TU_GAME_TYPE,
  displayName: 'Nối Từ',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  supportsBots: true,
  supportsSpectators: true,
};

export const NoiTuGame: GameModule<NoiTuEngine> = {
  definition: NoiTuDefinition,
  engine: new NoiTuEngine(),
  bot: NoiTuBot,
};

export { NoiTuBot } from './bot/bot.js';
export {
  MAX_PLAYERS as NOI_TU_MAX_PLAYERS,
  MIN_PLAYERS as NOI_TU_MIN_PLAYERS,
  NOI_TU_ENGINE_VERSION,
  NOI_TU_GAME_TYPE,
} from './domain/config.js';
export {
  DEFAULT_NOI_TU_CONFIG,
  parseSettings as parseNoiTuSettings,
  type NoiTuConfig,
  type NoiTuSettings,
} from './domain/game-config.js';
export { NoiTuRuleCodes, type NoiTuRuleCode } from './domain/errors.js';
export type { NoiTuAction } from './domain/actions.js';
export type { NoiTuState } from './domain/state.js';
export {
  firstSyllable as noiTuFirstSyllable,
  normalizeWord as normalizeNoiTuWord,
} from './dictionary/normalize.js';
export { NoiTuEngine } from './engine/engine.js';
export type {
  NoiTuLinkView,
  NoiTuOpenVoteView,
  NoiTuPlayerView,
  NoiTuSettledVoteView,
  NoiTuView,
} from './visibility/public-view.js';
