import { randomUUID } from 'node:crypto';
import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import {
  ErrorCodes,
  parseYoutubeVideoId,
  type MusicCommand,
  type MusicState,
} from '@bgp/shared-types';
import { AppError } from '../../common/errors/app-error.js';
import { AppConfig } from '../../config/app-config.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { RoomListeners } from './room-listeners.js';
import { QUEUE_FULL, RoomPlaylist } from './room-playlist.js';
import { YoutubeLookup } from './youtube-lookup.js';

/** Enough for an evening; past this a list is being flooded, not listened to. */
export const MAX_QUEUE = 50;

/**
 * Each room's music. Kept in memory and nowhere else, like its call: it is something to listen
 * to while playing, not something to get back after a restart. Any member of a room may change
 * it, and nobody else may see it.
 *
 * Music nobody is playing in their browser plays on for a while, so a page that reloads comes
 * back to it, and then stops where it is until somebody listens again.
 */
@Injectable()
export class MusicService implements OnApplicationShutdown {
  private readonly playlists = new Map<string, RoomPlaylist>();
  private readonly listeners = new RoomListeners();
  private readonly idleTimers = new Map<string, NodeJS.Timeout>();
  /** Told of a change nobody asked for, such as music that stopped for want of listeners. */
  private announce: (roomId: string) => void = () => undefined;

  constructor(
    private readonly rooms: RoomsService,
    private readonly youtube: YoutubeLookup,
    private readonly config: AppConfig,
  ) {}

  onApplicationShutdown(): void {
    for (const timer of this.idleTimers.values()) clearTimeout(timer);
    this.idleTimers.clear();
  }

  onChange(announce: (roomId: string) => void): void {
    this.announce = announce;
  }

  async assertMember(roomId: string, userId: string): Promise<void> {
    if (!(await this.rooms.isMember(roomId, userId))) {
      throw new AppError(ErrorCodes.NotRoomMember, 'Join the room before its music.', 403);
    }
  }

  state(roomId: string, nowMs = Date.now()): MusicState {
    return this.playlistOf(roomId).view(roomId, nowMs, this.listeners.namesOf(roomId));
  }

  /** This connection plays the room's music now. Music that stopped for want of it goes on. */
  async listen(roomId: string, userId: string, socketId: string): Promise<MusicState> {
    const room = await this.rooms.getDto(roomId);
    const member = room.members.find((one) => one.userId === userId);
    if (!member) {
      throw new AppError(ErrorCodes.NotRoomMember, 'Join the room before its music.', 403);
    }
    const { first, emptied } = this.listeners.add(roomId, socketId, userId, member.displayName);
    if (emptied) this.lostListeners(emptied);
    this.cancelIdle(roomId);
    if (first) this.playlists.get(roomId)?.resumeAfterNoListeners(Date.now());
    return this.state(roomId);
  }

  /** This connection no longer plays any room's music. Names the room it stopped, if any. */
  unlisten(socketId: string): string | null {
    const roomId = this.listeners.roomOf(socketId);
    const emptied = this.listeners.remove(socketId);
    if (emptied) this.lostListeners(emptied);
    return roomId;
  }

  /** Applies one member's command and hands back the room's music as it now stands. */
  async control(roomId: string, userId: string, command: MusicCommand): Promise<MusicState> {
    await this.assertMember(roomId, userId);
    if (command.type === 'add') await this.add(roomId, userId, command.url);
    else this.apply(roomId, command, Date.now());
    // Started where nobody listens: it gets the same while as music whose listeners left.
    if (!this.listeners.has(roomId)) this.lostListeners(roomId);
    return this.state(roomId);
  }

  /**
   * The room's members changed: whoever left stops listening, and a room that has nobody left
   * in it has nobody left to listen. Says whether who listens changed.
   */
  membersChanged(roomId: string, memberIds: ReadonlySet<string>): boolean {
    const before = this.listeners.namesOf(roomId).length;
    this.listeners.keepOnly(roomId, memberIds);
    if (memberIds.size === 0) {
      this.cancelIdle(roomId);
      this.playlists.delete(roomId);
      return false;
    }
    const changed = this.listeners.namesOf(roomId).length !== before;
    if (changed && !this.listeners.has(roomId)) this.lostListeners(roomId);
    return changed;
  }

  /** Nobody plays the room's music now: after a while it stops where it is. */
  private lostListeners(roomId: string): void {
    const playlist = this.playlists.get(roomId);
    if (!playlist?.isPlaying || this.idleTimers.has(roomId)) return;
    const stop = () => {
      this.idleTimers.delete(roomId);
      if (this.listeners.has(roomId)) return;
      playlist.pauseForNoListeners(Date.now());
      this.announce(roomId);
    };
    if (this.config.musicIdleGraceMs === 0) return stop();
    this.idleTimers.set(roomId, setTimeout(stop, this.config.musicIdleGraceMs));
  }

  private cancelIdle(roomId: string): void {
    const timer = this.idleTimers.get(roomId);
    if (!timer) return;
    clearTimeout(timer);
    this.idleTimers.delete(roomId);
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
      case 'move':
        return playlist.move(command.trackId, command.toIndex);
      case 'replay':
        if (playlist.replay(command.trackId, randomUUID(), nowMs) === QUEUE_FULL) {
          throw new AppError(ErrorCodes.MusicQueueFull, 'The list is full.', 409);
        }
        return;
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
