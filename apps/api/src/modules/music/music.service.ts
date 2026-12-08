import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  ErrorCodes,
  parseYoutubeVideoId,
  type MusicCommand,
  type MusicState,
} from '@bgp/shared-types';
import { AppError } from '../../common/errors/app-error.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { QUEUE_FULL, RoomPlaylist } from './room-playlist.js';
import { YoutubeLookup } from './youtube-lookup.js';

/** Enough for an evening; past this a list is being flooded, not listened to. */
export const MAX_QUEUE = 50;

/**
 * Each room's music. Kept in memory and nowhere else, like its call: it is something to listen
 * to while playing, not something to get back after a restart. Any member of a room may change
 * it, and nobody else may see it.
 */
@Injectable()
export class MusicService {
  private readonly playlists = new Map<string, RoomPlaylist>();

  constructor(
    private readonly rooms: RoomsService,
    private readonly youtube: YoutubeLookup,
  ) {}

  async assertMember(roomId: string, userId: string): Promise<void> {
    if (!(await this.rooms.isMember(roomId, userId))) {
      throw new AppError(ErrorCodes.NotRoomMember, 'Join the room before its music.', 403);
    }
  }

  state(roomId: string, nowMs = Date.now()): MusicState {
    return this.playlistOf(roomId).view(roomId, nowMs);
  }

  /** Applies one member's command and hands back the room's music as it now stands. */
  async control(roomId: string, userId: string, command: MusicCommand): Promise<MusicState> {
    await this.assertMember(roomId, userId);
    if (command.type === 'add') await this.add(roomId, userId, command.url);
    else this.apply(roomId, command, Date.now());
    return this.state(roomId);
  }

  /** A room that has nobody left in it has nobody left to listen. */
  forgetIfEmpty(roomId: string, memberCount: number): void {
    if (memberCount === 0) this.playlists.delete(roomId);
  }

  private async add(roomId: string, userId: string, url: string): Promise<void> {
    const videoId = parseYoutubeVideoId(url);
    if (videoId === null) {
      throw new AppError(ErrorCodes.MusicInvalidLink, 'That is not a YouTube video link.', 400);
    }
    const [found, room] = await Promise.all([
      this.youtube.lookup(videoId),
      this.rooms.getDto(roomId),
    ]);
    if (found === 'unavailable') {
      throw new AppError(
        ErrorCodes.MusicVideoUnavailable,
        'That video cannot be played here.',
        409,
      );
    }
    const addedBy = room.members.find((member) => member.userId === userId)?.displayName ?? '';
    const track = { id: randomUUID(), videoId, title: found?.title ?? null, addedBy };
    if (this.playlistOf(roomId).add(track, Date.now()) === QUEUE_FULL) {
      throw new AppError(ErrorCodes.MusicQueueFull, 'The list is full.', 409);
    }
  }

  private apply(roomId: string, command: Exclude<MusicCommand, { type: 'add' }>, nowMs: number) {
    const playlist = this.playlistOf(roomId);
    switch (command.type) {
      case 'play':
        return playlist.play(nowMs);
      case 'pause':
        return playlist.pause(nowMs);
      case 'seek':
        return playlist.seek(command.positionSec, nowMs);
      case 'skip':
        return playlist.skip(nowMs);
      case 'remove':
        return playlist.remove(command.trackId, nowMs);
      case 'ended':
        return void playlist.ended(command.trackId, nowMs);
    }
  }

  private playlistOf(roomId: string): RoomPlaylist {
    let playlist = this.playlists.get(roomId);
    if (!playlist) {
      playlist = new RoomPlaylist(MAX_QUEUE);
      this.playlists.set(roomId, playlist);
    }
    return playlist;
  }
}
