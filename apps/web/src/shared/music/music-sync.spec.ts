import type { MusicState } from '@bgp/shared-types';
import { describe, expect, it } from 'vitest';
import {
  BLOCKED_AFTER_MS,
  formatTime,
  looksBlocked,
  nextSyncStep,
  roomPosition,
  stuckSince,
  type PlayerSnapshot,
} from './music-sync';

const track = { id: 't1', videoId: 'dQw4w9WgXcQ', title: 'Song', addedBy: 'Ann' };

function heard(patch: Partial<MusicState> = {}, receivedAtMs = 0) {
  const state: MusicState = {
    roomId: 'room',
    current: track,
    queue: [],
    history: [],
    playing: true,
    listeners: [],
    positionSec: 10,
    revision: 1,
    ...patch,
  };
  return { state, receivedAtMs };
}

const player = (patch: Partial<PlayerSnapshot> = {}): PlayerSnapshot => ({
  trackId: 't1',
  status: 'playing',
  positionSec: 10,
  ...patch,
});

describe('keeping up with the room', () => {
  it('counts on from what was heard while playing, and not while paused', () => {
    expect(roomPosition(heard({}, 1_000), 4_000)).toBe(13);
    expect(roomPosition(heard({ playing: false }, 1_000), 4_000)).toBe(10);
  });

  it('loads the room’s track where the room is up to', () => {
    expect(nextSyncStep(heard(), player({ trackId: null, status: 'idle' }), 5_000)).toEqual({
      kind: 'load',
      videoId: track.videoId,
      trackId: 't1',
      at: 15,
      play: true,
    });
  });

  it('loads again when the same video comes round as a new track', () => {
    const step = nextSyncStep(heard({ current: { ...track, id: 't2' } }), player(), 0);
    expect(step).toMatchObject({ kind: 'load', trackId: 't2' });
  });

  it('leaves a player alone that is close enough', () => {
    expect(nextSyncStep(heard(), player({ positionSec: 11.5 }), 0)).toEqual({ kind: 'none' });
  });

  it('moves a player that has drifted, unless it is still buffering', () => {
    expect(nextSyncStep(heard(), player({ positionSec: 4 }), 0)).toEqual({ kind: 'seek', at: 10 });
    expect(nextSyncStep(heard(), player({ positionSec: 4, status: 'buffering' }), 0)).toEqual({
      kind: 'none',
    });
  });

  it('never moves a live stream, which has no place to keep', () => {
    expect(nextSyncStep(heard(), player({ positionSec: 5000, live: true }), 0)).toEqual({
      kind: 'none',
    });
    expect(
      nextSyncStep(heard(), player({ status: 'paused', positionSec: 5000, live: true }), 0),
    ).toEqual({
      kind: 'play',
      at: null,
    });
  });

  it('starts and stops with the room', () => {
    expect(nextSyncStep(heard(), player({ status: 'paused' }), 0)).toEqual({
      kind: 'play',
      at: null,
    });
    expect(nextSyncStep(heard({ playing: false }), player({ positionSec: 30 }), 0)).toEqual({
      kind: 'pause',
      at: 10,
    });
  });

  it('says so when its player reaches the end, and stops when the room has nothing on', () => {
    expect(nextSyncStep(heard(), player({ status: 'ended' }), 0)).toEqual({
      kind: 'ended',
      trackId: 't1',
    });
    expect(nextSyncStep(heard({ current: null }), player(), 0)).toEqual({ kind: 'stop' });
    expect(nextSyncStep(heard({ current: null }), player({ trackId: null }), 0)).toEqual({
      kind: 'none',
    });
  });

  it('writes times the way players show them', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(75.9)).toBe('1:15');
    expect(formatTime(3725)).toBe('1:02:05');
  });
});

describe('a browser that will not start the sound', () => {
  it('counts from when its player was first held while the room plays', () => {
    const held = player({ status: 'paused' });
    const since = stuckSince(null, heard(), held, 1_000);
    expect(since).toBe(1_000);
    expect(stuckSince(since, heard(), held, 2_000)).toBe(1_000);
    expect(looksBlocked(since, 1_000 + BLOCKED_AFTER_MS - 1)).toBe(false);
    expect(looksBlocked(since, 1_000 + BLOCKED_AFTER_MS)).toBe(true);
  });

  it('is not held once it plays, or while the room is paused', () => {
    expect(stuckSince(5, heard(), player({ status: 'playing' }), 9)).toBeNull();
    expect(stuckSince(5, heard(), player({ status: 'buffering' }), 9)).toBeNull();
    expect(stuckSince(5, heard({ playing: false }), player({ status: 'paused' }), 9)).toBeNull();
    expect(looksBlocked(null, 99_999)).toBe(false);
  });

  it('is not held while it is still loading another track', () => {
    expect(stuckSince(null, heard(), player({ trackId: 'old', status: 'idle' }), 9)).toBeNull();
  });
});
