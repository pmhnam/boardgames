import type { GameDefinition, GameModule } from '@bgp/game-core';
import { CaroBot } from './bot/bot.js';
import { CARO_GAME_TYPE, PLAYER_COUNT } from './domain/config.js';
import { CaroEngine } from './engine/engine.js';

export const CaroDefinition: GameDefinition = {
  gameType: CARO_GAME_TYPE,
  displayName: 'Caro',
  minPlayers: PLAYER_COUNT,
  maxPlayers: PLAYER_COUNT,
  supportsBots: true,
  supportsSpectators: true,
};

export const CaroGame: GameModule<CaroEngine> = {
  definition: CaroDefinition,
  engine: new CaroEngine(),
  bot: CaroBot,
};

export { CaroBot, CaroEngine };
export {
  CARO_GAME_TYPE,
  DEFAULT_CARO_CONFIG,
  DEFAULT_CARO_SETTINGS,
  parseSettings as parseCaroSettings,
} from './domain/config.js';
export type { CaroConfig, CaroSettings } from './domain/config.js';
export { CaroRuleCodes } from './domain/errors.js';
export type { Cell, Position } from './domain/board.js';
export type { CaroAction, PlaceStoneAction, ResignAction } from './domain/actions.js';
export type { CaroMove, CaroPhase, CaroState } from './domain/state.js';
export type { CaroView } from './visibility/public-view.js';
