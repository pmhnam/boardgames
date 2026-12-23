import { Controller, Get, Param } from '@nestjs/common';
import type { GameConfigDto, GameDefinitionDto } from '@bgp/shared-types';
import { GameConfigService } from './game-config.service.js';
import { GameListingService } from './game-listing.service.js';

@Controller('games')
export class GamesController {
  constructor(
    private readonly configs: GameConfigService,
    private readonly listings: GameListingService,
  ) {}

  /** Hidden games are listed too, flagged, so rooms and history made with them keep their names. */
  @Get()
  list(): Promise<GameDefinitionDto[]> {
    return this.listings.list();
  }

  @Get(':gameType/config')
  getConfig(@Param('gameType') gameType: string): Promise<GameConfigDto> {
    return this.configs.getCurrent(gameType);
  }
}
