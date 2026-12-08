import { Controller, Get, Param } from '@nestjs/common';
import type { GameConfigDto, GameDefinitionDto } from '@bgp/shared-types';
import { GameConfigService, toGameDefinitionDto } from './game-config.service.js';
import { GameRegistry } from './game-registry.js';
import { GameVisibilityService } from './game-visibility.service.js';

@Controller('games')
export class GamesController {
  constructor(
    private readonly registry: GameRegistry,
    private readonly configs: GameConfigService,
    private readonly visibility: GameVisibilityService,
  ) {}

  /** Hidden games are listed too, flagged, so rooms and history made with them keep their names. */
  @Get()
  async list(): Promise<GameDefinitionDto[]> {
    const hidden = await this.visibility.listHidden();
    return this.registry
      .list()
      .map((game) => toGameDefinitionDto(game, hidden.has(game.definition.gameType)));
  }

  @Get(':gameType/config')
  getConfig(@Param('gameType') gameType: string): Promise<GameConfigDto> {
    return this.configs.getCurrent(gameType);
  }
}
