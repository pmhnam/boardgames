import 'reflect-metadata';
import type { AddressInfo } from 'node:net';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  ClientEvents,
  ErrorCodes,
  ServerEvents,
  type Ack,
  type AuthSessionDto,
  type MusicClosedMessage,
  type MusicState,
  type RoomDto,
} from '@bgp/shared-types';
import { io, type Socket } from 'socket.io-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { VideoLookup } from '../src/modules/music/youtube-lookup.js';

interface Client {
  session: AuthSessionDto;
  states: MusicState[];
  closed: MusicClosedMessage[];
  api<T>(method: string, path: string, body?: unknown): Promise<{ status: number; body: T }>;
  emit<T>(event: string, payload?: unknown): Promise<Ack<T>>;
}

const SONG = 'dQw4w9WgXcQ';
const OTHER = 'jNQXAC9IVRw';
const BLOCKED = 'blockedVid0';

/** Stands in for YouTube, which a test must not depend on. */
const fakeYoutube = {
  lookup: (videoId: string): Promise<VideoLookup> =>
    Promise.resolve(videoId === BLOCKED ? 'unavailable' : { title: `Title of ${videoId}` }),
};

describe('listening together', () => {
  let app: INestApplication;
  let baseUrl: string;
  const sockets: Socket[] = [];

  beforeAll(async () => {
    process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? '';
    process.env.PGLITE_DATA_DIR = 'memory://';
    process.env.JWT_SECRET = 'test-secret';

    const { AppModule } = await import('../src/app.module.js');
    const { configureApp } = await import('../src/configure-app.js');
    const { YoutubeLookup } = await import('../src/modules/music/youtube-lookup.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(YoutubeLookup)
      .useValue(fakeYoutube)
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.listen(0);
    const { port } = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterAll(async () => {
    for (const socket of sockets) socket.disconnect();
    await app?.close();
  });

  async function request<T>(method: string, path: string, token?: string, body?: unknown) {
    const response = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: (await response.json()) as T };
  }

  async function createClient(displayName: string): Promise<Client> {
    const { body: session } = await request<AuthSessionDto>('POST', '/auth/guest', undefined, {
      displayName,
    });
    const socket = io(baseUrl, {
      auth: { token: session.accessToken },
      transports: ['websocket'],
      forceNew: true,
    });
    sockets.push(socket);
    await new Promise((resolve, reject) => {
      socket.once('connect', () => resolve(undefined));
      socket.once('connect_error', reject);
    });
    const client: Client = {
      session,
      states: [],
      closed: [],
      api: (method, path, body) => request(method, path, session.accessToken, body),
      emit: (event, payload) => socket.emitWithAck(event, payload),
    };
    socket.on(ServerEvents.MusicState, (message: MusicState) => client.states.push(message));
    socket.on(ServerEvents.MusicClosed, (message: MusicClosedMessage) =>
      client.closed.push(message),
    );
    return client;
  }

  async function waitFor<T>(read: () => T | undefined, what: string): Promise<T> {
    for (let attempt = 0; attempt < 200; attempt++) {
      const value = read();
      if (value !== undefined) return value;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error(`Timed out waiting for ${what}`);
  }

  async function roomOf(...members: Client[]): Promise<RoomDto> {
    const [host, ...guests] = members as [Client, ...Client[]];
    const { body: room } = await host.api<RoomDto>('POST', '/rooms', { gameType: 'splendor' });
    for (const guest of guests) await guest.api('POST', `/rooms/${room.id}/join`);
    return room;
  }

  const sync = (client: Client, roomId: string) =>
    client.emit<MusicState>(ClientEvents.MusicSync, { roomId });
  const control = (client: Client, roomId: string, command: unknown) =>
    client.emit<MusicState>(ClientEvents.MusicControl, { roomId, command });

  it('plays a pasted link for everyone listening in the room', async () => {
    const [ann, ben] = [await createClient('MusicAnn'), await createClient('MusicBen')];
    const room = await roomOf(ann, ben);

    expect(await sync(ann, room.id)).toMatchObject({
      ok: true,
      data: { roomId: room.id, current: null, queue: [], playing: false },
    });
    expect((await sync(ben, room.id)).ok).toBe(true);

    const added = await control(ann, room.id, {
      type: 'add',
      url: `https://youtu.be/${SONG}?si=share`,
    });
    expect(added).toMatchObject({
      ok: true,
      data: {
        current: { videoId: SONG, title: `Title of ${SONG}`, addedBy: 'MusicAnn' },
        playing: true,
      },
    });
    const heard = await waitFor(() => ben.states[0], 'ben to hear the song start');
    expect(heard.current?.videoId).toBe(SONG);

    await control(ben, room.id, { type: 'add', url: `https://www.youtube.com/watch?v=${OTHER}` });
    await control(ben, room.id, { type: 'pause' });
    const paused = await waitFor(
      () => ann.states.find((state) => !state.playing),
      'ann to hear the pause',
    );
    expect(paused.queue.map((track) => track.videoId)).toEqual([OTHER]);

    // Every browser reports the end; the list moves on once.
    const trackId = paused.current?.id;
    await control(ann, room.id, { type: 'ended', trackId });
    const after = await control(ben, room.id, { type: 'ended', trackId });
    expect(after).toMatchObject({ ok: true, data: { current: { videoId: OTHER }, queue: [] } });

    // What played is kept, and can be lined up again, then moved about in the queue.
    expect(after.ok && after.data.history.map((track) => track.videoId)).toEqual([SONG]);
    const played = after.ok ? after.data.history[0]!.id : '';
    await control(ann, room.id, { type: 'replay', trackId: played });
    await control(ann, room.id, { type: 'add', url: `https://youtu.be/${OTHER}` });
    const lined = await sync(ann, room.id);
    const last = lined.ok ? lined.data.queue[1]!.id : '';
    const moved = await control(ben, room.id, { type: 'move', trackId: last, toIndex: 0 });
    expect(moved.ok && moved.data.queue.map((track) => track.videoId)).toEqual([OTHER, SONG]);
  });

  it('turns away what is not a playable YouTube video', async () => {
    const ann = await createClient('LinkAnn');
    const room = await roomOf(ann);
    const notALink = await control(ann, room.id, { type: 'add', url: 'https://example.com/x' });
    expect(notALink).toMatchObject({ ok: false, error: { code: ErrorCodes.MusicInvalidLink } });
    const blocked = await control(ann, room.id, {
      type: 'add',
      url: `https://youtu.be/${BLOCKED}`,
    });
    expect(blocked).toMatchObject({
      ok: false,
      error: { code: ErrorCodes.MusicVideoUnavailable },
    });
  });

  it('keeps a room’s music to its members', async () => {
    const [ann, eve] = [await createClient('PrivateAnn'), await createClient('PrivateEve')];
    const room = await roomOf(ann);
    expect(await sync(eve, room.id)).toMatchObject({
      ok: false,
      error: { code: ErrorCodes.NotRoomMember },
    });
    expect(await control(eve, room.id, { type: 'skip' })).toMatchObject({
      ok: false,
      error: { code: ErrorCodes.NotRoomMember },
    });
  });

  it('stops telling someone who leaves the room', async () => {
    const [ann, ben] = [await createClient('LeaveAnn'), await createClient('LeaveBen')];
    const room = await roomOf(ann, ben);
    await sync(ann, room.id);
    await sync(ben, room.id);
    await ben.api('POST', `/rooms/${room.id}/leave`);
    expect(await waitFor(() => ben.closed[0], 'ben to be told')).toEqual({ roomId: room.id });

    await control(ann, room.id, { type: 'add', url: SONG });
    await waitFor(() => ann.states[0], 'ann to hear the song');
    expect(ben.states).toEqual([]);
  });

  it('tells the room who is listening, and when they stop', async () => {
    const [ann, ben] = [await createClient('HearAnn'), await createClient('HearBen')];
    const room = await roomOf(ann, ben);
    await sync(ann, room.id);
    const listened = await ben.emit<MusicState>(ClientEvents.MusicListen, { roomId: room.id });
    expect(listened).toMatchObject({ ok: true, data: { listeners: ['HearBen'] } });
    await waitFor(
      () => ann.states.find((state) => state.listeners.includes('HearBen')),
      'ann to hear that ben listens',
    );
    await ben.emit(ClientEvents.MusicUnlisten, { roomId: room.id });
    await waitFor(
      () => ann.states.find((state, index) => index > 0 && state.listeners.length === 0),
      'ann to hear that ben stopped',
    );
  });
});
