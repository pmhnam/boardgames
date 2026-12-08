import type { GameDefinition, GameModule } from '@bgp/game-core';
import { MAX_PLAYERS, MIN_PLAYERS, TIM_SO_GAME_TYPE } from './domain/config.js';
import { TimSoEngine } from './engine/engine.js';

export const TimSoDefinition: GameDefinition = {
  gameType: TIM_SO_GAME_TYPE,
  displayName: 'Tìm Số',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  supportsBots: false,
  supportsSpectators: true,
};

export const TimSoGame: GameModule<TimSoEngine> = {
  definition: TimSoDefinition,
  engine: new TimSoEngine(),
};

export { TimSoEngine };
export { MAX_PLAYERS, MIN_PLAYERS, TIM_SO_GAME_TYPE } from './domain/config.js';
export {
  DEFAULT_TIM_SO_CONFIG,
  isCountOnOffer as isTimSoCountOnOffer,
  parseSettings as parseTimSoSettings,
} from './domain/game-config.js';
export type { TimSoBoard, TimSoConfig, TimSoSettings } from './domain/game-config.js';
export { TimSoRuleCodes } from './domain/errors.js';
export type { ClaimAction, TimSoAction } from './domain/actions.js';
export type { TimSoClaim, TimSoState } from './domain/state.js';
export type { TimSoView } from './visibility/public-view.js';
