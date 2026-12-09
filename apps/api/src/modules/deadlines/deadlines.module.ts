import { Module } from '@nestjs/common';
import { GamesModule } from '../games/games.module.js';
import { MatchesModule } from '../matches/matches.module.js';
import { DeadlineRunnerService } from './deadline-runner.service.js';

@Module({
  imports: [GamesModule, MatchesModule],
  providers: [DeadlineRunnerService],
})
export class DeadlinesModule {}
