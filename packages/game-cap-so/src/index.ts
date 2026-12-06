import type { GameDefinition, GameModule } from '@bgp/game-core';
import { CapSoBot } from './bot/bot.js';
import { CAP_SO_GAME_TYPE, MAX_PLAYERS, MIN_PLAYERS } from './domain/config.js';
import { CapSoEngine } from './engine/engine.js';

export const CapSoDefinition: GameDefinition = {
  gameType: CAP_SO_GAME_TYPE,
  displayName: 'Cặp Số',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,
  supportsBots: true,
  supportsSpectators: true,
};

export const CapSoGame: GameModule<CapSoEngine> = {
  definition: CapSoDefinition,
  engine: new CapSoEngine(),
  bot: CapSoBot,
};

export { CapSoBot, CapSoEngine };
export { CAP_SO_GAME_TYPE, MAX_PLAYERS, MIN_PLAYERS } from './domain/config.js';
export { DEFAULT_CAP_SO_CONFIG } from './domain/game-config.js';
export type { CapSoConfig, CapSoSettings } from './domain/game-config.js';
export { CapSoRuleCodes } from './domain/errors.js';
export type { Cell } from './domain/board.js';
export type { AddNumbersAction, CapSoAction, TakePairAction } from './domain/actions.js';
export type { CapSoLastMove, CapSoPhase, CapSoState } from './domain/state.js';
export type { CapSoView } from './visibility/public-view.js';
