import { Module } from '@nestjs/common';
import { GameConfigRepository } from './game-config.repository.js';
import { GameConfigService } from './game-config.service.js';
import { GameRegistry } from './game-registry.js';
import { GameVisibilityRepository } from './game-visibility.repository.js';
import { GameVisibilityService } from './game-visibility.service.js';
import { GamesController } from './games.controller.js';
import { registeredGames } from './registered-games.js';

@Module({
  controllers: [GamesController],
  providers: [
    GameConfigRepository,
    GameConfigService,
    GameVisibilityRepository,
    GameVisibilityService,
    {
      provide: GameRegistry,
      useFactory: () => {
        const registry = new GameRegistry();
        for (const game of registeredGames) registry.register(game);
        return registry;
      },
    },
  ],
  exports: [GameRegistry, GameConfigService, GameVisibilityService],
})
export class GamesModule {}
