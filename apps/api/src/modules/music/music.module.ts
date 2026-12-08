import { Module } from '@nestjs/common';
import { RoomsModule } from '../rooms/rooms.module.js';
import { MusicGateway } from './music.gateway.js';
import { MusicService } from './music.service.js';
import { YoutubeLookup } from './youtube-lookup.js';

@Module({
  imports: [RoomsModule],
  providers: [YoutubeLookup, MusicService, MusicGateway],
})
export class MusicModule {}
