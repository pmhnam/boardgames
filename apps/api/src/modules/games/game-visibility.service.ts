import { Injectable, Logger } from '@nestjs/common';
import { ErrorCodes } from '@bgp/shared-types';
import { AppError } from '../../common/errors/app-error.js';
import { GameRegistry } from './game-registry.js';
import { GameVisibilityRepository } from './game-visibility.repository.js';

/**
 * Which games players are offered. Hiding a game stops new rooms being opened for it or
 * switched to it; rooms and matches that already exist are left to carry on and finish.
 */
@Injectable()
export class GameVisibilityService {
  private readonly logger = new Logger(GameVisibilityService.name);

  constructor(
    private readonly visibility: GameVisibilityRepository,
    private readonly registry: GameRegistry,
  ) {}

  listHidden(): Promise<Set<string>> {
    return this.visibility.listHidden();
  }

  /** Refuses a game players may not start anything new with. */
  async requireOffered(gameType: string): Promise<void> {
    this.registry.get(gameType);
    if (await this.visibility.isHidden(gameType)) {
      throw new AppError(ErrorCodes.GameHidden, 'This game is not available right now.', 409);
    }
  }

  async setHidden(gameType: string, hidden: boolean, byUserId: string): Promise<void> {
    this.registry.get(gameType);
    await this.visibility.set(gameType, hidden, byUserId);
    this.logger.log({ event: hidden ? 'game_hidden' : 'game_shown', gameType, byUserId });
  }
}
