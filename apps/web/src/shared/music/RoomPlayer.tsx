import type { MusicTrack } from '@bgp/shared-types';
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  looksBlocked,
  nextSyncStep,
  stuckSince,
  type HeardState,
  type PlayerSnapshot,
} from './music-sync';
import { loadYoutubeApi, PlayerState, UNPLAYABLE_ERRORS, type YoutubePlayer } from './youtube-api';

/** How often a player is checked against the room, besides whenever the room changes. */
const SYNC_INTERVAL_MS = 1000;

function snapshotOf(player: YoutubePlayer, trackId: string | null): PlayerSnapshot {
  const state = player.getPlayerState();
  const status =
    state === PlayerState.Playing
      ? 'playing'
      : state === PlayerState.Buffering
        ? 'buffering'
        : state === PlayerState.Paused
          ? 'paused'
          : state === PlayerState.Ended
            ? 'ended'
            : 'idle';
  const live = player.getVideoData?.()?.isLive === true;
  return { trackId, status, positionSec: player.getCurrentTime() || 0, live };
}

export interface Progress {
  at: number;
  duration: number;
  live: boolean;
  /** The title the player found, for a track YouTube would not name when it was added. */
  title: string | null;
}

export const NO_PROGRESS: Progress = { at: 0, duration: 0, live: false, title: null };

interface PlayerProps {
  heard: HeardState;
  volume: number;
  /** Set to what starts the sound from a press, for when the browser held it back. */
  resumeRef: MutableRefObject<(() => void) | null>;
  /** The browser holds the sound back until the person touches the page, or no longer does. */
  onBlocked(blocked: boolean): void;
  /** The player says where it is, for the progress bar, and what it has loaded. */
  onProgress(progress: Progress): void;
  onEnded(trackId: string): void;
  onUnplayable(track: MusicTrack): void;
  onBroken(): void;
}

/**
 * YouTube's own player, small and without its controls: the room's controls are the ones that
 * count. It follows the room: loads what the room plays, starts and stops with it, and is moved
 * back when it drifts.
 */
export function RoomPlayer({
  heard,
  volume,
  resumeRef,
  onBlocked,
  onProgress,
  onEnded,
  onUnplayable,
  onBroken,
}: PlayerProps) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YoutubePlayer | null>(null);
  const loadedTrackId = useRef<string | null>(null);
  const reportedEnd = useRef<string | null>(null);
  const heldSince = useRef<number | null>(null);
  const blocked = useRef(false);
  const latest = useRef({ heard, volume, onBlocked, onProgress, onEnded, onUnplayable });
  latest.current = { heard, volume, onBlocked, onProgress, onEnded, onUnplayable };
  const [ready, setReady] = useState(false);

  const sync = useRef(() => {
    try {
      follow();
    } catch {
      // A player that is not ready for a question is asked again on the next tick. Its quirks
      // must never take the room's page down with them.
    }
  });

  function follow() {
    const yt = player.current;
    if (!yt) return;
    const now = Date.now();
    const { heard: room } = latest.current;
    const snapshot = snapshotOf(yt, loadedTrackId.current);
    heldSince.current = stuckSince(heldSince.current, room, snapshot, now);
    const isBlocked = looksBlocked(heldSince.current, now);
    if (isBlocked !== blocked.current) {
      blocked.current = isBlocked;
      latest.current.onBlocked(isBlocked);
    }
    const step = nextSyncStep(room, snapshot, now);
    switch (step.kind) {
      case 'load':
        loadedTrackId.current = step.trackId;
        reportedEnd.current = null;
        if (step.play) yt.loadVideoById({ videoId: step.videoId, startSeconds: step.at });
        else yt.cueVideoById({ videoId: step.videoId, startSeconds: step.at });
        break;
      case 'stop':
        loadedTrackId.current = null;
        yt.stopVideo();
        break;
      case 'play':
        if (step.at !== null) yt.seekTo(step.at, true);
        yt.playVideo();
        break;
      case 'pause':
        yt.pauseVideo();
        if (step.at !== null) yt.seekTo(step.at, true);
        break;
      case 'seek':
        yt.seekTo(step.at, true);
        break;
      case 'ended':
        if (reportedEnd.current !== step.trackId) {
          reportedEnd.current = step.trackId;
          latest.current.onEnded(step.trackId);
        }
        break;
    }
    latest.current.onProgress({
      at: yt.getCurrentTime() || 0,
      duration: yt.getDuration() || 0,
      live: snapshot.live === true,
      title: yt.getVideoData?.()?.title || null,
    });
  }

  useEffect(() => {
    let live = true;
    const element = host.current;
    if (!element) return;
    const mount = document.createElement('div');
    element.appendChild(mount);
    loadYoutubeApi()
      .then((api) => {
        if (!live) return;
        player.current = new api.Player(mount, {
          width: '100%',
          height: '100%',
          playerVars: {
            controls: 0,
            disablekb: 1,
            playsinline: 1,
            rel: 0,
            fs: 0,
            iv_load_policy: 3,
          },
          events: {
            onReady: () => {
              if (!live) return;
              player.current?.setVolume(latest.current.volume);
              setReady(true);
              sync.current();
            },
            onStateChange: () => sync.current(),
            onError: ({ data }) => {
              const track = latest.current.heard.state.current;
              if (UNPLAYABLE_ERRORS.has(data) && track?.id === loadedTrackId.current && track) {
                latest.current.onUnplayable(track);
              }
            },
          },
        });
      })
      .catch(() => {
        if (live) onBroken();
      });
    return () => {
      live = false;
      player.current?.destroy();
      player.current = null;
      loadedTrackId.current = null;
      element.replaceChildren();
    };
    // Made once per listening; the room's changes reach it through `latest`.
  }, []);

  useEffect(() => {
    if (ready) sync.current();
  }, [ready, heard]);

  // Called from a press, which is what lets a browser start the sound.
  useEffect(() => {
    resumeRef.current = () => {
      try {
        heldSince.current = null;
        player.current?.playVideo();
      } catch {
        // Not ready yet: the next tick tries again.
      }
    };
    return () => {
      resumeRef.current = null;
    };
  }, [resumeRef]);

  useEffect(() => {
    if (ready) player.current?.setVolume(volume);
  }, [ready, volume]);

  useEffect(() => {
    if (!ready) return;
    const timer = setInterval(() => sync.current(), SYNC_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [ready]);

  return <div ref={host} className="music-player" aria-hidden="true" />;
}
