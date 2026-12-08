import type { GameDefinition, GameModule } from '@bgp/game-core';
import { BanTauBot } from './bot/bot.js';
import { BAN_TAU_GAME_TYPE, PLAYER_COUNT } from './domain/config.js';
import { BanTauEngine } from './engine/engine.js';

export const BanTauDefinition: GameDefinition = {
  gameType: BAN_TAU_GAME_TYPE,
  displayName: 'Bắn Tàu',
  minPlayers: PLAYER_COUNT,
  maxPlayers: PLAYER_COUNT,
  supportsBots: true,
  supportsSpectators: true,
};

export const BanTauGame: GameModule<BanTauEngine> = {
  definition: BanTauDefinition,
  engine: new BanTauEngine(),
  bot: BanTauBot,
};

export { BanTauBot, BanTauEngine };
export {
  BAN_TAU_GAME_TYPE,
  DEFAULT_BAN_TAU_CONFIG,
  DEFAULT_BAN_TAU_SETTINGS,
  parseSettings as parseBanTauSettings,
} from './domain/config.js';
export type { BanTauConfig, BanTauSettings } from './domain/config.js';
export { BanTauRuleCodes } from './domain/errors.js';
export type {
  BanTauAction,
  FireAction,
  Orientation,
  PlaceFleetAction,
  ShipPlacement,
} from './domain/actions.js';
export type { BanTauPhase, BanTauState, Cell, LastShot, ShotResult } from './domain/state.js';
export { checkFleet, checkPlacement, shipCells } from './rules/fleet.rules.js';
export type { FleetCheck, PlacedShip, PlacementProblem } from './rules/fleet.rules.js';
export { randomFleet } from './random/random-fleet.js';
export type { FleetRandom } from './random/random-fleet.js';
export type { BanTauView, ShipView, ShotView, WatersView } from './visibility/public-view.js';
