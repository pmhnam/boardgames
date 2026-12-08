import { describe, expect, it } from 'vitest';
import { QUEUE_FULL, RoomPlaylist } from './room-playlist.js';

const track = (id: string) => ({
  id,
  videoId: `video${id}`.padEnd(11, 'x'),
  title: id,
  addedBy: 'Ann',
});

describe('a room’s music', () => {
  it('plays the first track added at once and lines up the rest', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.add(track('b'), 0);
    const state = list.view('room', 0);
    expect(state.current?.id).toBe('a');
    expect(state.queue.map((t) => t.id)).toEqual(['b']);
    expect(state.playing).toBe(true);
  });

  it('counts the time played since, without a timer', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 1_000);
    expect(list.view('room', 4_500).positionSec).toBe(3.5);
  });

  it('holds its place while paused and goes on from there', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.pause(10_000);
    expect(list.view('room', 60_000)).toMatchObject({ playing: false, positionSec: 10 });
    list.play(60_000);
    expect(list.view('room', 62_000).positionSec).toBe(12);
  });

  it('jumps to where it is sent, and never before the start', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.seek(90, 5_000);
    expect(list.view('room', 6_000).positionSec).toBe(91);
    list.seek(-4, 6_000);
    expect(list.view('room', 6_000).positionSec).toBe(0);
  });

  it('moves on when skipped, and falls silent at the end of the list', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.add(track('b'), 0);
    list.skip(5_000);
    expect(list.view('room', 5_000)).toMatchObject({ current: { id: 'b' }, positionSec: 0 });
    list.skip(6_000);
    expect(list.view('room', 7_000)).toMatchObject({
      current: null,
      playing: false,
      positionSec: 0,
    });
    expect(list.isEmpty).toBe(true);
  });

  it('moves on once when every browser says the track ended', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.add(track('b'), 0);
    list.add(track('c'), 0);
    expect(list.ended('a', 1_000)).toBe(true);
    expect(list.ended('a', 1_001)).toBe(false);
    expect(list.view('room', 1_001).current?.id).toBe('b');
  });

  it('takes a track out of the queue, and skips it when it is the one playing', () => {
    const list = new RoomPlaylist(10);
    for (const id of ['a', 'b', 'c']) list.add(track(id), 0);
    list.remove('c', 0);
    expect(list.view('room', 0).queue.map((t) => t.id)).toEqual(['b']);
    list.remove('a', 0);
    expect(list.view('room', 0)).toMatchObject({ current: { id: 'b' }, queue: [] });
  });

  it('refuses to queue past its limit', () => {
    const list = new RoomPlaylist(1);
    list.add(track('a'), 0);
    list.add(track('b'), 0);
    expect(list.add(track('c'), 0)).toBe(QUEUE_FULL);
    expect(list.view('room', 0).queue).toHaveLength(1);
  });

  it('counts every change, and only changes', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    const before = list.view('room', 0).revision;
    list.play(0);
    list.remove('nothing', 0);
    expect(list.view('room', 0).revision).toBe(before);
    list.pause(0);
    expect(list.view('room', 0).revision).toBe(before + 1);
  });

  it('stops where it is for want of listeners, and goes on when someone listens again', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.pauseForNoListeners(20_000);
    expect(list.view('room', 90_000)).toMatchObject({ playing: false, positionSec: 20 });
    list.resumeAfterNoListeners(90_000);
    expect(list.view('room', 95_000)).toMatchObject({ playing: true, positionSec: 25 });
  });

  it('stays paused for the next listener when a person paused it', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.pause(5_000);
    list.pauseForNoListeners(6_000);
    list.resumeAfterNoListeners(9_000);
    expect(list.view('room', 9_000).playing).toBe(false);
  });

  it('forgets why it stopped once a person pauses or moves it on', () => {
    const list = new RoomPlaylist(10);
    list.add(track('a'), 0);
    list.add(track('b'), 0);
    list.pauseForNoListeners(1_000);
    list.pause(2_000);
    list.resumeAfterNoListeners(3_000);
    expect(list.view('room', 3_000).playing).toBe(false);
    list.play(3_000);
    list.pauseForNoListeners(4_000);
    list.skip(5_000);
    list.pause(5_000);
    list.resumeAfterNoListeners(6_000);
    expect(list.view('room', 6_000)).toMatchObject({ current: { id: 'b' }, playing: false });
  });

  it('says who is listening', () => {
    const list = new RoomPlaylist(10);
    expect(list.view('room', 0).listeners).toEqual([]);
    expect(list.view('room', 0, ['Ann', 'Bo']).listeners).toEqual(['Ann', 'Bo']);
  });
});
