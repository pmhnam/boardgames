import { Module } from '@nestjs/common';
import { GameConfigRepository } from './game-config.repository.js';
import { GameConfigService } from './game-config.service.js';
import { GameRegistry } from './game-registry.js';
import { GameListingRepository } from './game-listing.repository.js';
import { GameListingService } from './game-listing.service.js';
import { GamesController } from './games.controller.js';
import { registeredGames } from './registered-games.js';

@Module({
  controllers: [GamesController],
  providers: [
    GameConfigRepository,
    GameConfigService,
    GameListingRepository,
    GameListingService,
    {
      provide: GameRegistry,
      useFactory: () => {
        const registry = new GameRegistry();
        for (const game of registeredGames) registry.register(game);
        return registry;
      },
    },
  ],
  exports: [GameRegistry, GameConfigService, GameListingService],
})
export class GamesModule {}
