import type { GameDefinition, GameModule } from '@bgp/game-core';
import { XepSoBot } from './bot/bot.js';
import { MAX_PLAYERS, MIN_PLAYERS, XEP_SO_GAME_TYPE } from './domain/config.js';
import { XepSoEngine } from './engine/engine.js';

export const XepSoDefinition: GameDefinition = {
  gameType: XEP_SO_GAME_TYPE,
  displayName: 'Xếp Số',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  supportsBots: true,
  supportsSpectators: true,
};

export const XepSoGame: GameModule<XepSoEngine> = {
  definition: XepSoDefinition,
  engine: new XepSoEngine(),
  bot: XepSoBot,
};

export { XepSoBot } from './bot/bot.js';
export { XEP_SO_ENGINE_VERSION, XEP_SO_GAME_TYPE } from './domain/config.js';
export {
  DEFAULT_XEP_SO_CONFIG,
  parseSettings as parseXepSoSettings,
  type XepSoConfig,
  type XepSoSettings,
} from './domain/game-config.js';
export { XepSoRuleCodes, type XepSoRuleCode } from './domain/errors.js';
export type { XepSoAction } from './domain/actions.js';
export type { XepSoState } from './domain/state.js';
export {
  SUITS as XEP_SO_SUITS,
  type Suit as XepSoSuit,
  type Tile as XepSoTile,
} from './domain/tiles.js';
export { readSet as readXepSoSet, type SetReading as XepSoSetReading } from './rules/set.rules.js';
export { XepSoEngine } from './engine/engine.js';
export type {
  XepSoLastMoveView,
  XepSoPlayerView,
  XepSoSetView,
  XepSoView,
} from './visibility/public-view.js';
