import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import {
  ClientEvents,
  ErrorCodes,
  ServerEvents,
  type Ack,
  type MusicClosedMessage,
  type MusicState,
} from '@bgp/shared-types';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';
import { AppError } from '../../common/errors/app-error.js';
import { PlatformEvents, type RoomUpdatedEvent } from '../../common/events/platform-events.js';
import { parseWithSchema } from '../../common/pipes/zod-validation.pipe.js';
import { RateLimiter } from '../../common/rate-limit/rate-limiter.js';
import { toAck } from '../../common/realtime/ack.js';
import { GATEWAY_OPTIONS } from '../../common/realtime/gateway-options.js';
import { musicControlSchema, musicRoomSchema } from './music.schemas.js';
import { MusicService } from './music.service.js';

/** Set by the realtime gateway's handshake check, which every connection has passed. */
type MusicSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, { userId: string }>;

// Dragging along the progress bar sends a few seeks; anything past this is not a person.
const CONTROL_BURST = 10;
const CONTROLS_PER_SECOND = 2;

const musicChannel = (roomId: string) => `music:${roomId}`;

/**
 * Transport for a room's music: who hears about it, and passing members' commands on. The music
 * itself never comes here; each browser fetches it from YouTube.
 */
@WebSocketGateway(GATEWAY_OPTIONS)
export class MusicGateway implements OnGatewayInit, OnGatewayDisconnect {
  @WebSocketServer()
  private server: Server;

  private readonly logger = new Logger(MusicGateway.name);
  private readonly limiters = new WeakMap<MusicSocket, RateLimiter>();

  constructor(private readonly music: MusicService) {}

  afterInit(): void {
    this.music.onChange((roomId) => this.broadcast(roomId));
  }

  /** A closed page plays nothing: once nobody plays a room's music, it stops after a while. */
  handleDisconnect(socket: MusicSocket): void {
    const roomId = this.music.unlisten(socket.id);
    if (roomId) this.broadcast(roomId);
  }

  /** This browser plays the room's music now. */
  @SubscribeMessage(ClientEvents.MusicListen)
  listen(
    @ConnectedSocket() socket: MusicSocket,
    @MessageBody() body: unknown,
  ): Promise<Ack<MusicState>> {
    return toAck(this.logger, async () => {
      const { roomId } = parseWithSchema(musicRoomSchema, body);
      const before = this.music.unlisten(socket.id);
      const state = await this.music.listen(roomId, socket.data.userId, socket.id);
      // Gone while its membership was being looked up: nothing else would ever notice.
      if (socket.disconnected) {
        this.handleDisconnect(socket);
        return state;
      }
      await socket.join(musicChannel(roomId));
      if (before && before !== roomId) this.broadcast(before);
      this.server.to(musicChannel(roomId)).emit(ServerEvents.MusicState, state);
      return state;
    });
  }

  @SubscribeMessage(ClientEvents.MusicUnlisten)
  unlisten(
    @ConnectedSocket() socket: MusicSocket,
    @MessageBody() body: unknown,
  ): Promise<Ack<null>> {
    return toAck(this.logger, () => {
      parseWithSchema(musicRoomSchema, body);
      this.handleDisconnect(socket);
      return null;
    });
  }

  /** Starts telling this connection about the room's music, and says how it stands now. */
  @SubscribeMessage(ClientEvents.MusicSync)
  sync(
    @ConnectedSocket() socket: MusicSocket,
    @MessageBody() body: unknown,
  ): Promise<Ack<MusicState>> {
    return toAck(this.logger, async () => {
      const { roomId } = parseWithSchema(musicRoomSchema, body);
      await this.music.assertMember(roomId, socket.data.userId);
      await socket.join(musicChannel(roomId));
      return this.music.state(roomId);
    });
  }

  @SubscribeMessage(ClientEvents.MusicLeave)
  leave(@ConnectedSocket() socket: MusicSocket, @MessageBody() body: unknown): Promise<Ack<null>> {
    return toAck(this.logger, async () => {
      const { roomId } = parseWithSchema(musicRoomSchema, body);
      await socket.leave(musicChannel(roomId));
      return null;
    });
  }

  @SubscribeMessage(ClientEvents.MusicControl)
  control(
    @ConnectedSocket() socket: MusicSocket,
    @MessageBody() body: unknown,
  ): Promise<Ack<MusicState>> {
    return toAck(this.logger, async () => {
      if (!this.limiterOf(socket).tryConsume()) {
        throw new AppError(ErrorCodes.RateLimited, 'Too many changes. Slow down.', 429);
      }
      const { roomId, command } = parseWithSchema(musicControlSchema, body);
      const state = await this.music.control(roomId, socket.data.userId, command);
      this.server.to(musicChannel(roomId)).emit(ServerEvents.MusicState, state);
      return state;
    });
  }

  /** Someone who left the room, or was removed from it, stops hearing its music. */
  @OnEvent(PlatformEvents.RoomUpdated)
  async onRoomUpdated(event: RoomUpdatedEvent): Promise<void> {
    const memberIds = new Set(event.room.members.map((member) => member.userId));
    const channel = musicChannel(event.roomId);
    for (const socket of await this.server.in(channel).fetchSockets()) {
      if (memberIds.has(socket.data.userId as string)) continue;
      socket.leave(channel);
      const message: MusicClosedMessage = { roomId: event.roomId };
      socket.emit(ServerEvents.MusicClosed, message);
    }
    if (this.music.membersChanged(event.roomId, memberIds)) this.broadcast(event.roomId);
  }

  private broadcast(roomId: string): void {
    this.server.to(musicChannel(roomId)).emit(ServerEvents.MusicState, this.music.state(roomId));
  }

  private limiterOf(socket: MusicSocket): RateLimiter {
    let limiter = this.limiters.get(socket);
    if (!limiter) {
      limiter = new RateLimiter(CONTROL_BURST, CONTROLS_PER_SECOND);
      this.limiters.set(socket, limiter);
    }
    return limiter;
  }
}
