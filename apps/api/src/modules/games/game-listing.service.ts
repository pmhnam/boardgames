import { Injectable, Logger } from '@nestjs/common';
import type { GameModule } from '@bgp/game-core';
import {
  ErrorCodes,
  type GameDefinitionDto,
  type UpdateGameListingRequest,
} from '@bgp/shared-types';
import { AppError } from '../../common/errors/app-error.js';
import {
  GameListingRepository,
  type GameListingChanges,
  type GameListingRecord,
} from './game-listing.repository.js';
import { bringToFront, sortByPosition } from './game-order.js';
import { GameRegistry } from './game-registry.js';

/** A game as it is offered, given what an administrator changed about it, if anything. */
function toDefinitionDto(
  { definition, engine, bot }: GameModule,
  listing: GameListingRecord | undefined,
): GameDefinitionDto {
  return {
    gameType: definition.gameType,
    displayName: listing?.displayName ?? definition.displayName,
    description: { vi: listing?.descriptionVi ?? null, en: listing?.descriptionEn ?? null },
    minPlayers: definition.minPlayers,
    maxPlayers: definition.maxPlayers,
    supportsBots: definition.supportsBots,
    supportsSpectators: definition.supportsSpectators,
    engineVersion: engine.engineVersion,
    hidden: listing?.hidden ?? false,
    autoplayEnabled: bot !== undefined && (listing?.autoplayEnabled ?? true),
  };
}

/**
 * How games are offered to players: which ones, in what order, under what name and description,
 * and whether the computer may play for someone. Hiding a game stops new rooms being opened for
 * it or switched to it, and turning autoplay off stops seats being handed over; rooms and
 * matches that already exist are left to carry on and finish.
 */
@Injectable()
export class GameListingService {
  private readonly logger = new Logger(GameListingService.name);

  constructor(
    private readonly listings: GameListingRepository,
    private readonly registry: GameRegistry,
  ) {}

  /** Every registered game, in the order players see them. Hidden ones are included, flagged. */
  async list(): Promise<GameDefinitionDto[]> {
    const listings = new Map((await this.listings.list()).map((row) => [row.gameType, row]));
    const order = sortByPosition(
      this.registry.list().map((game) => game.definition.gameType),
      new Map([...listings].map(([gameType, row]) => [gameType, row.position])),
    );
    return order.map((gameType) =>
      toDefinitionDto(this.registry.get(gameType), listings.get(gameType)),
    );
  }

  /** Refuses a game players may not start anything new with. */
  async requireOffered(gameType: string): Promise<void> {
    this.registry.get(gameType);
    if ((await this.listings.find(gameType))?.hidden) {
      throw new AppError(ErrorCodes.GameHidden, 'This game is not available right now.', 409);
    }
  }

  /** Refuses to let the computer take over a seat where that is turned off, or impossible. */
  async requireAutoplay(gameType: string): Promise<void> {
    this.requireBot(gameType);
    if ((await this.listings.find(gameType))?.autoplayEnabled === false) {
      throw new AppError(
        ErrorCodes.AutoplayDisabled,
        'The computer cannot play for you in this game right now.',
        409,
      );
    }
  }

  async update(gameType: string, request: UpdateGameListingRequest, byUserId: string) {
    const { definition } = this.registry.get(gameType);
    if (request.autoplayEnabled !== undefined) this.requireBot(gameType);

    const changes: GameListingChanges = {};
    if (request.hidden !== undefined) changes.hidden = request.hidden;
    if (request.autoplayEnabled !== undefined) changes.autoplayEnabled = request.autoplayEnabled;
    if (request.displayName !== undefined) {
      // Its own name is no change at all, and keeps following the game if that is ever renamed.
      changes.displayName =
        request.displayName === definition.displayName ? null : request.displayName;
    }
    if (request.description?.vi !== undefined) changes.descriptionVi = request.description.vi;
    if (request.description?.en !== undefined) changes.descriptionEn = request.description.en;
    if (Object.keys(changes).length === 0) return;

    await this.listings.update(gameType, changes, byUserId);
    this.logger.log({ event: 'game_listing_changed', gameType, changes, byUserId });
  }

  /** Puts the named games first, in that order. The rest follow in the order they had. */
  async setOrder(gameTypes: readonly string[], byUserId: string): Promise<void> {
    for (const gameType of gameTypes) this.registry.get(gameType);
    const current = (await this.list()).map((game) => game.gameType);
    const order = bringToFront(current, gameTypes);
    await this.listings.setOrder(order, byUserId);
    this.logger.log({ event: 'games_reordered', order, byUserId });
  }

  private requireBot(gameType: string): void {
    if (!this.registry.get(gameType).bot) {
      throw new AppError(ErrorCodes.BotsNotSupported, 'This game does not support bots.', 409);
    }
  }
}
