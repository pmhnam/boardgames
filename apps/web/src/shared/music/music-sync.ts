import type { MusicState } from '@bgp/shared-types';

/** Further apart than this, a player is moved to where the room is. Less is not worth a skip. */
export const DRIFT_TOLERANCE_SEC = 2;

/** The room's music as it was sent, and when this browser received it. */
export interface HeardState {
  state: MusicState;
  receivedAtMs: number;
}

/** Where the room is up to now, counting on from what the server last said. */
export function roomPosition({ state, receivedAtMs }: HeardState, nowMs: number): number {
  if (!state.playing) return state.positionSec;
  return state.positionSec + Math.max(0, nowMs - receivedAtMs) / 1000;
}

/** What one browser's player is doing, in the terms the sync needs. */
export interface PlayerSnapshot {
  /** The track it has loaded, by the room's id for it; null for none. */
  trackId: string | null;
  status: 'playing' | 'buffering' | 'paused' | 'ended' | 'idle';
  positionSec: number;
  /** A live stream: everyone watching it is at its live edge, so there is no place to keep. */
  live?: boolean;
}

export type SyncStep =
  | { kind: 'none' }
  | { kind: 'stop' }
  | { kind: 'load'; videoId: string; trackId: string; at: number; play: boolean }
  | { kind: 'play'; at: number | null }
  | { kind: 'pause'; at: number | null }
  | { kind: 'seek'; at: number }
  | { kind: 'ended'; trackId: string };

/** The one thing to do to bring a player in line with the room. */
export function nextSyncStep(heard: HeardState, player: PlayerSnapshot, nowMs: number): SyncStep {
  const { current, playing } = heard.state;
  if (current === null) return player.trackId === null ? { kind: 'none' } : { kind: 'stop' };
  const at = roomPosition(heard, nowMs);
  if (player.trackId !== current.id) {
    return { kind: 'load', videoId: current.videoId, trackId: current.id, at, play: playing };
  }
  // At the end it stays there; the room moves on once some player says so.
  if (player.status === 'ended')
    return playing ? { kind: 'ended', trackId: current.id } : { kind: 'none' };
  const off = !player.live && Math.abs(player.positionSec - at) > DRIFT_TOLERANCE_SEC;
  if (playing) {
    if (player.status === 'paused' || player.status === 'idle')
      return { kind: 'play', at: off ? at : null };
    // A player still buffering is behind for a reason; moving it would only start that again.
    return off && player.status === 'playing' ? { kind: 'seek', at } : { kind: 'none' };
  }
  if (player.status === 'playing' || player.status === 'buffering') {
    return { kind: 'pause', at: off ? at : null };
  }
  return off ? { kind: 'seek', at } : { kind: 'none' };
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatTime(totalSec: number): string {
  const whole = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = String(whole % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

/** A player kept from starting this long while the room plays is taken to be held by the browser. */
export const BLOCKED_AFTER_MS = 2500;

/**
 * Since when a player has been kept from playing what the room plays, or null while it is not.
 * After a reload a browser often refuses to start sound until the person touches the page.
 */
export function stuckSince(
  previous: number | null,
  heard: HeardState,
  player: PlayerSnapshot,
  nowMs: number,
): number | null {
  const { current, playing } = heard.state;
  const held =
    playing &&
    current !== null &&
    player.trackId === current.id &&
    (player.status === 'paused' || player.status === 'idle');
  if (!held) return null;
  return previous ?? nowMs;
}

export function looksBlocked(since: number | null, nowMs: number): boolean {
  return since !== null && nowMs - since >= BLOCKED_AFTER_MS;
}
