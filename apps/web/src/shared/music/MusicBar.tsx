import type { ApiError, MusicTrack } from '@bgp/shared-types';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { errorText } from '../i18n/errors';
import { useT } from '../i18n/useT';
import {
  formatTime,
  nextSyncStep,
  roomPosition,
  type HeardState,
  type PlayerSnapshot,
} from './music-sync';
import { useMusicActions, useMusicView } from './MusicProvider';
import { loadYoutubeApi, PlayerState, UNPLAYABLE_ERRORS, type YoutubePlayer } from './youtube-api';
import './music.css';

/** How often a player is checked against the room, besides whenever the room changes. */
const SYNC_INTERVAL_MS = 1000;

function NoteIcon() {
  return (
    <svg className="music-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 18V5l11-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="17" cy="16" r="3" />
    </svg>
  );
}

function trackName(t: ReturnType<typeof useT>, track: MusicTrack): string {
  return track.title ?? t('music.untitled', { id: track.videoId });
}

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

interface Progress {
  at: number;
  duration: number;
  live: boolean;
  /** The title the player found, for a track YouTube would not name when it was added. */
  title: string | null;
}

const NO_PROGRESS: Progress = { at: 0, duration: 0, live: false, title: null };

interface PlayerProps {
  heard: HeardState;
  volume: number;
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
function RoomPlayer({ heard, volume, onProgress, onEnded, onUnplayable, onBroken }: PlayerProps) {
  const host = useRef<HTMLDivElement>(null);
  const player = useRef<YoutubePlayer | null>(null);
  const loadedTrackId = useRef<string | null>(null);
  const reportedEnd = useRef<string | null>(null);
  const latest = useRef({ heard, volume, onProgress, onEnded, onUnplayable });
  latest.current = { heard, volume, onProgress, onEnded, onUnplayable };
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

/** In the header, on a page of a room whose music bar is not showing. */
export function MusicOpenButton() {
  const t = useT();
  const { roomId, open } = useMusicView();
  const { setOpen } = useMusicActions();
  if (roomId === null || open) return null;
  return (
    <button type="button" className="secondary music-open" onClick={() => setOpen(true)}>
      <NoteIcon />
      <span>{t('music.open')}</span>
    </button>
  );
}

/**
 * Under the header while a room's music is in view or being listened to: what is playing, the
 * room's controls, whether this browser plays along, and the list of what comes next.
 */
export function MusicBar() {
  const t = useT();
  const { roomId, heard, listening, open, volume } = useMusicView();
  const { listen, stopListening, control, setVolume, setOpen } = useMusicActions();
  const [link, setLink] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [dragging, setDragging] = useState<number | null>(null);
  const [, tick] = useState(0);
  const listId = useId();
  const linkId = useId();

  const current = heard?.state.current ?? null;
  const playing = heard?.state.playing ?? false;
  const queue = heard?.state.queue ?? [];

  // Without a player to ask, the time shown counts on from what the server said.
  useEffect(() => {
    if (listening || !playing) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [listening, playing]);

  useEffect(() => {
    setProgress(NO_PROGRESS);
  }, [current?.id]);

  if (!open || roomId === null) return null;

  const send = async (command: Parameters<typeof control>[0]) => {
    setError(await control(command));
  };

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (link.trim() === '' || adding) return;
    const sent = link.trim();
    setAdding(true);
    const refused = await control({ type: 'add', url: sent });
    setAdding(false);
    setError(refused);
    // Whatever was pasted in the meantime is the next one to add: keep it.
    if (!refused) setLink((typed) => (typed.trim() === sent ? '' : typed));
  };

  const at = listening ? progress.at : heard ? roomPosition(heard, Date.now()) : 0;
  const shownAt = dragging ?? at;
  const canSeek = listening && progress.duration > 0 && !progress.live;
  const currentName = current
    ? (current.title ?? (listening ? progress.title : null) ?? trackName(t, current))
    : '';

  const commitSeek = () => {
    if (dragging === null) return;
    void send({ type: 'seek', positionSec: dragging });
    setDragging(null);
  };

  return (
    <section className="music-bar" aria-label={t('music.label')}>
      <div className="music-row">
        {listening && heard && (
          <RoomPlayer
            heard={heard}
            volume={volume}
            onProgress={setProgress}
            onEnded={(trackId) => void control({ type: 'ended', trackId })}
            onUnplayable={(track) => {
              setProblem(t('music.unplayable', { title: trackName(t, track) }));
              void control({ type: 'ended', trackId: track.id });
            }}
            onBroken={() => {
              setProblem(t('music.playerFailed'));
              stopListening();
            }}
          />
        )}
        {!listening && <NoteIcon />}
        <div className="music-now">
          {current ? (
            <>
              <span className="music-title" title={currentName}>
                {currentName}
              </span>
              <span className="music-meta muted">
                {listening && progress.live ? t('music.live') : formatTime(shownAt)}
                {canSeek && ` / ${formatTime(progress.duration)}`}
                {' · '}
                {t('music.addedBy', { name: current.addedBy })}
              </span>
            </>
          ) : (
            <span className="muted">{t('music.nothing')}</span>
          )}
        </div>
        <div className="music-controls">
          {current && (
            <>
              <button
                type="button"
                className="secondary"
                onClick={() => void send({ type: playing ? 'pause' : 'play' })}
              >
                {playing ? t('music.pause') : t('music.play')}
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => void send({ type: 'skip' })}
              >
                {t('music.skip')}
              </button>
            </>
          )}
          <button
            type="button"
            className="secondary"
            aria-expanded={showList}
            aria-controls={listId}
            onClick={() => setShowList((shown) => !shown)}
          >
            {queue.length > 0 ? t('music.listCount', { n: queue.length }) : t('music.list')}
          </button>
          {listening ? (
            <button type="button" className="music-listen on" onClick={stopListening}>
              {t('music.stopListening')}
            </button>
          ) : (
            <button
              type="button"
              className="music-listen"
              onClick={() => {
                setProblem(null);
                listen();
              }}
            >
              {t('music.listen')}
            </button>
          )}
          {!listening && !current && (
            <button type="button" className="secondary" onClick={() => setOpen(false)}>
              {t('music.close')}
            </button>
          )}
        </div>
      </div>
      {current && canSeek && (
        <input
          type="range"
          className="music-progress"
          aria-label={t('music.position')}
          min={0}
          max={Math.ceil(progress.duration)}
          step={1}
          value={Math.min(shownAt, progress.duration)}
          onChange={(event) => setDragging(Number(event.target.value))}
          onPointerUp={commitSeek}
          onKeyUp={commitSeek}
          onBlur={commitSeek}
        />
      )}
      {(error || problem) && (
        <p className="error music-error" role="alert">
          {error ? errorText(t, error) : problem}
        </p>
      )}
      {showList && (
        <div id={listId} className="music-panel">
          <form className="music-add" onSubmit={(event) => void add(event)}>
            <label htmlFor={linkId} className="sr-only">
              {t('music.linkLabel')}
            </label>
            <input
              id={linkId}
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder={t('music.linkPlaceholder')}
              value={link}
              onChange={(event) => setLink(event.target.value)}
            />
            <button type="submit" disabled={adding || link.trim() === ''}>
              {adding ? t('music.adding') : t('music.add')}
            </button>
          </form>
          {listening && (
            <label className="music-volume">
              <span>{t('music.volume')}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(event) => setVolume(Number(event.target.value))}
              />
            </label>
          )}
          {queue.length === 0 ? (
            <p className="muted music-empty">{t('music.queueEmpty')}</p>
          ) : (
            <ol className="music-queue">
              {queue.map((track) => (
                <li key={track.id}>
                  <span className="music-title">{trackName(t, track)}</span>
                  <span className="muted"> · {track.addedBy}</span>
                  <button
                    type="button"
                    className="secondary music-remove"
                    aria-label={t('music.remove', { title: trackName(t, track) })}
                    onClick={() => void send({ type: 'remove', trackId: track.id })}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}
