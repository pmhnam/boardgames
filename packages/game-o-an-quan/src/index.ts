import type { GameDefinition, GameModule } from '@bgp/game-core';
import { OAnQuanBot } from './bot/bot.js';
import { O_AN_QUAN_GAME_TYPE, PLAYER_COUNT } from './domain/config.js';
import { OAnQuanEngine } from './engine/engine.js';

export const OAnQuanDefinition: GameDefinition = {
  gameType: O_AN_QUAN_GAME_TYPE,
  displayName: 'Ô Ăn Quan',
  minPlayers: PLAYER_COUNT,
  maxPlayers: PLAYER_COUNT,
  supportsBots: true,
  supportsSpectators: true,
};

export const OAnQuanGame: GameModule<OAnQuanEngine> = {
  definition: OAnQuanDefinition,
  engine: new OAnQuanEngine(),
  bot: OAnQuanBot,
};

export { OAnQuanBot, OAnQuanEngine };
export {
  DEFAULT_O_AN_QUAN_CONFIG,
  DEFAULT_O_AN_QUAN_SETTINGS,
  O_AN_QUAN_GAME_TYPE,
  parseSettings as parseOAnQuanSettings,
} from './domain/config.js';
export type { OAnQuanConfig, OAnQuanSettings } from './domain/config.js';
export { OAnQuanRuleCodes } from './domain/errors.js';
export { cellsOf, quanIndexOf, quanPits, ringSize } from './domain/board.js';
export type { Direction } from './domain/board.js';
export type { OAnQuanAction, SowAction } from './domain/actions.js';
export type {
  OAnQuanBoard,
  OAnQuanEndReason,
  OAnQuanMove,
  OAnQuanPhase,
  OAnQuanScatter,
  OAnQuanState,
  OAnQuanStep,
} from './domain/state.js';
export type { LegalMove } from './rules/move.rules.js';
export type { OAnQuanView } from './visibility/public-view.js';
