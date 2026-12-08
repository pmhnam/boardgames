import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppConfig } from '../../config/app-config.js';
import type { RoomsService } from '../rooms/rooms.service.js';
import { MusicService } from './music.service.js';
import type { YoutubeLookup } from './youtube-lookup.js';

const ROOM = '00000000-0000-4000-8000-000000000001';
const GRACE_MS = 1_000;
const members = [
  { userId: 'ann', displayName: 'Ann' },
  { userId: 'bo', displayName: 'Bo' },
];

function makeService() {
  const rooms = {
    isMember: (_roomId: string, userId: string) =>
      Promise.resolve(members.some((member) => member.userId === userId)),
    getDto: () => Promise.resolve({ id: ROOM, members }),
  } as unknown as RoomsService;
  const youtube = { lookup: () => Promise.resolve({ title: 'Song' }) } as unknown as YoutubeLookup;
  const config = { musicIdleGraceMs: GRACE_MS } as AppConfig;
  const service = new MusicService(rooms, youtube, config);
  const announced: string[] = [];
  service.onChange((roomId) => announced.push(roomId));
  return { service, announced };
}

describe('music nobody listens to', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('plays on for a while once its last listener goes, then stops where it is', async () => {
    const { service, announced } = makeService();
    await service.listen(ROOM, 'ann', 's1');
    await service.control(ROOM, 'ann', { type: 'add', url: 'https://youtu.be/dQw4w9WgXcQ' });
    vi.advanceTimersByTime(5_000);
    service.unlisten('s1');
    vi.advanceTimersByTime(GRACE_MS - 1);
    expect(service.state(ROOM).playing).toBe(true);
    vi.advanceTimersByTime(1);
    expect(service.state(ROOM)).toMatchObject({ playing: false, listeners: [] });
    expect(service.state(ROOM).positionSec).toBeCloseTo(6, 1);
    expect(announced).toEqual([ROOM]);
  });

  it('keeps playing for a page that reloads within the while', async () => {
    const { service } = makeService();
    await service.listen(ROOM, 'ann', 's1');
    await service.control(ROOM, 'ann', { type: 'add', url: 'https://youtu.be/dQw4w9WgXcQ' });
    service.unlisten('s1');
    vi.advanceTimersByTime(GRACE_MS / 2);
    await service.listen(ROOM, 'ann', 's2');
    vi.advanceTimersByTime(GRACE_MS * 5);
    expect(service.state(ROOM)).toMatchObject({ playing: true, listeners: ['Ann'] });
  });

  it('goes on from where it stopped when someone listens again', async () => {
    const { service } = makeService();
    await service.control(ROOM, 'ann', { type: 'add', url: 'https://youtu.be/dQw4w9WgXcQ' });
    vi.advanceTimersByTime(GRACE_MS);
    expect(service.state(ROOM).playing).toBe(false);
    vi.advanceTimersByTime(60_000);
    const state = await service.listen(ROOM, 'bo', 's1');
    expect(state.playing).toBe(true);
    expect(state.positionSec).toBeCloseTo(GRACE_MS / 1000, 1);
  });

  it('counts a person once, and plays on while any of their tabs listens', async () => {
    const { service } = makeService();
    await service.listen(ROOM, 'ann', 's1');
    await service.listen(ROOM, 'ann', 's2');
    await service.control(ROOM, 'ann', { type: 'add', url: 'https://youtu.be/dQw4w9WgXcQ' });
    expect(service.state(ROOM).listeners).toEqual(['Ann']);
    service.unlisten('s1');
    vi.advanceTimersByTime(GRACE_MS * 2);
    expect(service.state(ROOM).playing).toBe(true);
  });

  it('stops counting a listener who left the room', async () => {
    const { service } = makeService();
    await service.listen(ROOM, 'ann', 's1');
    await service.control(ROOM, 'ann', { type: 'add', url: 'https://youtu.be/dQw4w9WgXcQ' });
    expect(service.membersChanged(ROOM, new Set(['bo']))).toBe(true);
    vi.advanceTimersByTime(GRACE_MS);
    expect(service.state(ROOM)).toMatchObject({ playing: false, listeners: [] });
  });

  it('refuses a listener who is not in the room', async () => {
    const { service } = makeService();
    await expect(service.listen(ROOM, 'stranger', 's1')).rejects.toThrow();
  });
});
