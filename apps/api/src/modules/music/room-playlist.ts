import type { MusicState, MusicTrack } from '@bgp/shared-types';

/** What `add` refuses: the list already holds as much as anyone will get through. */
export const QUEUE_FULL = 'queue-full' as const;

/** How much of what played a room keeps to look back on. */
export const HISTORY_LENGTH = 20;

/**
 * What one room is listening to: a current track, what comes after it, and where playback is
 * up to. Where it is up to is kept as a position at a moment, so it needs no timer: anyone
 * asking later is told how far it has gone since. Every method takes the time from its caller.
 */
export class RoomPlaylist {
  private current: MusicTrack | null = null;
  private readonly queue: MusicTrack[] = [];
  /** The latest first. */
  private readonly history: MusicTrack[] = [];
  private playing = false;
  /** Seconds into `current` at `anchorMs`. */
  private positionSec = 0;
  private anchorMs = 0;
  private revision = 0;
  /** Paused because nobody was listening, not by anyone: the next listener takes it on again. */
  private pausedForNoListeners = false;

  constructor(private readonly maxQueue: number) {}

  /** Plays the track at once when nothing is playing, and otherwise puts it last in line. */
  add(track: MusicTrack, nowMs: number): typeof QUEUE_FULL | void {
    if (this.current === null) {
      this.start(track, nowMs);
    } else {
      if (this.queue.length >= this.maxQueue) return QUEUE_FULL;
      this.queue.push(track);
    }
    this.revision++;
  }

  play(nowMs: number): void {
    this.pausedForNoListeners = false;
    if (this.current === null || this.playing) return;
    this.anchorMs = nowMs;
    this.playing = true;
    this.revision++;
  }

  pause(nowMs: number): void {
    this.pausedForNoListeners = false;
    if (this.current === null || !this.playing) return;
    this.positionSec = this.positionAt(nowMs);
    this.anchorMs = nowMs;
    this.playing = false;
    this.revision++;
  }

  seek(positionSec: number, nowMs: number): void {
    if (this.current === null) return;
    this.positionSec = Math.max(0, positionSec);
    this.anchorMs = nowMs;
    this.revision++;
  }

  /** Moves on to the next track, or to silence when there is none. */
  skip(nowMs: number): void {
    if (this.current === null) return;
    this.remember(this.current);
    this.advance(nowMs);
  }

  private advance(nowMs: number): void {
    const next = this.queue.shift();
    if (next) this.start(next, nowMs);
    else this.stop();
    this.revision++;
  }

  /**
   * Every browser playing along says so when its player reaches the end. Only the first, the one
   * naming the track still current, moves the list on; the rest are late and change nothing.
   */
  ended(trackId: string, nowMs: number): boolean {
    if (this.current?.id !== trackId) return false;
    this.skip(nowMs);
    return true;
  }

  /**
   * Takes a track out of the queue, or moves past it when it is the one playing. Either way it
   * was not wanted, so it is not kept in the history.
   */
  remove(trackId: string, nowMs: number): void {
    if (this.current?.id === trackId) return this.advance(nowMs);
    const index = this.queue.findIndex((track) => track.id === trackId);
    if (index === -1) return;
    this.queue.splice(index, 1);
    this.revision++;
  }

  /** Puts a queued track at `toIndex` in the queue, or last when that is past the end. */
  move(trackId: string, toIndex: number): void {
    const from = this.queue.findIndex((track) => track.id === trackId);
    if (from === -1) return;
    const to = Math.min(Math.max(0, toIndex), this.queue.length - 1);
    if (to === from) return;
    const [track] = this.queue.splice(from, 1);
    this.queue.splice(to, 0, track!);
    this.revision++;
  }

  /**
   * Lines up a track from the history again, under a new id so the list can tell the two apart.
   * Says what was done: nothing when the history no longer has it.
   */
  replay(trackId: string, newId: string, nowMs: number): typeof QUEUE_FULL | boolean {
    const played = this.history.find((track) => track.id === trackId);
    if (!played) return false;
    if (this.add({ ...played, id: newId }, nowMs) === QUEUE_FULL) return QUEUE_FULL;
    return true;
  }

  /** Nobody is playing the room's music: it stops where it is, until somebody listens again. */
  pauseForNoListeners(nowMs: number): void {
    if (this.current === null || !this.playing) return;
    this.pause(nowMs);
    this.pausedForNoListeners = true;
  }

  /** Somebody listens again: music that stopped for want of listeners goes on from there. */
  resumeAfterNoListeners(nowMs: number): void {
    if (!this.pausedForNoListeners) return;
    this.play(nowMs);
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  get isEmpty(): boolean {
    return this.current === null;
  }

  view(roomId: string, nowMs: number, listeners: string[] = []): MusicState {
    return {
      roomId,
      current: this.current,
      queue: [...this.queue],
      history: [...this.history],
      playing: this.playing,
      listeners,
      positionSec: this.current === null ? 0 : this.positionAt(nowMs),
      revision: this.revision,
    };
  }

  private positionAt(nowMs: number): number {
    if (!this.playing) return this.positionSec;
    return this.positionSec + Math.max(0, nowMs - this.anchorMs) / 1000;
  }

  private remember(track: MusicTrack): void {
    this.history.unshift(track);
    if (this.history.length > HISTORY_LENGTH) this.history.length = HISTORY_LENGTH;
  }

  private start(track: MusicTrack, nowMs: number): void {
    this.pausedForNoListeners = false;
    this.current = track;
    this.positionSec = 0;
    this.anchorMs = nowMs;
    this.playing = true;
  }

  private stop(): void {
    this.pausedForNoListeners = false;
    this.current = null;
    this.positionSec = 0;
    this.playing = false;
  }
}
