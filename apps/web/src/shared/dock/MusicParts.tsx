import type { ApiError, MusicCommand, MusicTrack } from '@bgp/shared-types';
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import { errorText } from '../i18n/errors';
import { useT, type Translate } from '../i18n/useT';
import { formatTime, roomPosition } from '../music/music-sync';
import { useMusicActions, useMusicView } from '../music/MusicProvider';
import { NO_PROGRESS, RoomPlayer, type Progress } from '../music/RoomPlayer';
import {
  HeadphonesIcon,
  NoteIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  SkipIcon,
  SpeakerIcon,
  TrashIcon,
} from './icons';

export function trackName(t: Translate, track: MusicTrack): string {
  return track.title ?? t('music.untitled', { id: track.videoId });
}

function thumbnailOf(track: MusicTrack): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(track.videoId)}/mqdefault.jpg`;
}

function Thumb({ track, className }: { track: MusicTrack; className: string }) {
  return <img className={className} src={thumbnailOf(track)} alt="" loading="lazy" />;
}

/**
 * Everything the bar and the panel share about the room's music: what plays, where it is up to,
 * what this browser's player says, and why the last thing tried went wrong.
 */
export function useMusicDock() {
  const t = useT();
  const view = useMusicView();
  const actions = useMusicActions();
  const { heard, listening } = view;
  const [error, setError] = useState<ApiError | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [dragging, setDragging] = useState<number | null>(null);
  const [blocked, setBlocked] = useState(false);
  const resumeRef = useRef<(() => void) | null>(null);
  const [, tick] = useState(0);

  const current = heard?.state.current ?? null;
  const playing = heard?.state.playing ?? false;

  // Without a player to ask, the time shown counts on from what the server said.
  useEffect(() => {
    if (listening || !playing) return;
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [listening, playing]);

  useEffect(() => {
    setProgress(NO_PROGRESS);
  }, [current?.id]);

  useEffect(() => {
    if (!listening) setBlocked(false);
  }, [listening]);

  // Held back by the browser: the first touch anywhere on the page is allowed to start it.
  useEffect(() => {
    if (!blocked) return;
    const resume = () => resumeRef.current?.();
    document.addEventListener('pointerdown', resume, { once: true });
    document.addEventListener('keydown', resume, { once: true });
    return () => {
      document.removeEventListener('pointerdown', resume);
      document.removeEventListener('keydown', resume);
    };
  }, [blocked]);

  const send = async (command: MusicCommand) => {
    setError(await actions.control(command));
  };

  const at = listening ? progress.at : heard ? roomPosition(heard, Date.now()) : 0;
  const shownAt = dragging ?? at;
  const canSeek = listening && progress.duration > 0 && !progress.live;
  const currentName = current
    ? (current.title ?? (listening ? progress.title : null) ?? trackName(t, current))
    : '';

  const player =
    listening && heard ? (
      <RoomPlayer
        heard={heard}
        volume={view.volume}
        resumeRef={resumeRef}
        onBlocked={setBlocked}
        onProgress={setProgress}
        onEnded={(trackId) => void actions.control({ type: 'ended', trackId })}
        onUnplayable={(track) => {
          setProblem(t('music.unplayable', { title: trackName(t, track) }));
          void actions.control({ type: 'ended', trackId: track.id });
        }}
        onBroken={() => {
          setProblem(t('music.playerFailed'));
          actions.stopListening();
        }}
      />
    ) : null;

  return {
    ...view,
    ...actions,
    current,
    playing,
    queue: heard?.state.queue ?? [],
    listeners: heard?.state.listeners ?? [],
    progress,
    shownAt,
    canSeek,
    currentName,
    blocked,
    player,
    message: error ? errorText(t, error) : problem,
    send,
    setError,
    clearMessage() {
      setError(null);
      setProblem(null);
    },
    resume: () => resumeRef.current?.(),
    startListening() {
      setProblem(null);
      actions.listen();
    },
    dragTo: setDragging,
    commitSeek() {
      if (dragging === null) return;
      void send({ type: 'seek', positionSec: dragging });
      setDragging(null);
    },
  };
}

export type MusicDock = ReturnType<typeof useMusicDock>;

/** The music's own volume, for this browser only. */
function VolumeControl({ music, id }: { music: MusicDock; id?: string }) {
  const t = useT();
  return (
    <label className="dock-volume" id={id}>
      <SpeakerIcon level={music.volume} />
      <span className="sr-only">{t('music.volume')}</span>
      <input
        type="range"
        className="dock-range"
        min={0}
        max={100}
        value={music.volume}
        onChange={(event) => music.setVolume(Number(event.target.value))}
      />
    </label>
  );
}

function listenersLabel(t: Translate, listeners: string[]): string {
  return listeners.length === 0
    ? t('music.nobodyListening')
    : t('music.listeners', { n: listeners.length });
}

/** The music in the bar: what plays, and play, skip, and whether this browser plays along. */
export function MusicStrip({ music, onAdd }: { music: MusicDock; onAdd(): void }) {
  const t = useT();
  const { current, playing, listening, listeners } = music;

  return (
    <div className="dock-music">
      <div className="dock-art">
        {music.player}
        {!listening &&
          (current ? (
            <Thumb track={current} className="dock-thumb" />
          ) : (
            <span className="dock-thumb empty">
              <NoteIcon />
            </span>
          ))}
      </div>
      <div className="dock-now">
        {current ? (
          <>
            <span className="dock-title" title={music.currentName}>
              {music.currentName}
            </span>
            <span className="dock-meta muted">
              <span className="dock-time">
                {listening && music.progress.live ? t('music.live') : formatTime(music.shownAt)}
                {music.canSeek && ` / ${formatTime(music.progress.duration)}`}
              </span>
              <span
                className="dock-listeners"
                title={
                  listeners.length > 0
                    ? t('music.listenersTitle', { names: listeners.join(', ') })
                    : undefined
                }
              >
                <HeadphonesIcon />
                {listenersLabel(t, listeners)}
              </span>
            </span>
          </>
        ) : (
          <button type="button" className="dock-add-first link" onClick={onAdd}>
            <PlusIcon />
            {t('music.addSong')}
          </button>
        )}
      </div>
      {music.blocked && (
        <button type="button" className="dock-resume" onClick={music.resume}>
          <PlayIcon />
          <span>{t('music.resume')}</span>
        </button>
      )}
      <div className="dock-buttons">
        {current && (
          <>
            <button
              type="button"
              className="dock-button primary"
              aria-label={playing ? t('music.pause') : t('music.play')}
              title={playing ? t('music.pause') : t('music.play')}
              onClick={() => void music.send({ type: playing ? 'pause' : 'play' })}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button
              type="button"
              className="dock-button hide-sm"
              aria-label={t('music.skip')}
              title={t('music.skip')}
              onClick={() => void music.send({ type: 'skip' })}
            >
              <SkipIcon />
            </button>
          </>
        )}
        <span className="dock-listen-group">
          <button
            type="button"
            className={listening ? 'dock-button on' : 'dock-button'}
            aria-pressed={listening}
            aria-label={listening ? t('music.stopListening') : t('music.listen')}
            title={listening ? t('music.stopListening') : t('music.listen')}
            onClick={listening ? music.stopListening : music.startListening}
          >
            <HeadphonesIcon off={!listening} />
            <span className="dock-button-text hide-sm">
              {listening ? t('music.stopListening') : t('music.listen')}
            </span>
          </button>
          {listening && (
            <span className="dock-volume-pop hide-sm">
              <VolumeControl music={music} />
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

/** The thin line along the bottom of the bar: how far into the track, and where to go. */
export function MusicProgress({ music }: { music: MusicDock }) {
  const t = useT();
  if (!music.current) return null;
  const { duration, live } = music.progress;
  if (music.canSeek) {
    return (
      <input
        type="range"
        className="dock-progress seek"
        aria-label={t('music.position')}
        min={0}
        max={Math.ceil(duration)}
        step={1}
        value={Math.min(music.shownAt, duration)}
        style={{ '--fill': `${(Math.min(music.shownAt, duration) / duration) * 100}%` } as never}
        onChange={(event) => music.dragTo(Number(event.target.value))}
        onPointerUp={music.commitSeek}
        onKeyUp={music.commitSeek}
        onBlur={music.commitSeek}
      />
    );
  }
  const fill = duration > 0 && !live ? (Math.min(music.shownAt, duration) / duration) * 100 : 0;
  return (
    <span className="dock-progress" aria-hidden="true">
      <span style={{ width: `${fill}%` }} />
    </span>
  );
}

/** The music in full: add a link, what plays now, what comes next, and taking any of it out. */
export function MusicPanel({
  music,
  linkRef,
}: {
  music: MusicDock;
  linkRef: RefObject<HTMLInputElement | null>;
}) {
  const t = useT();
  const linkId = useId();
  const [link, setLink] = useState('');
  const [adding, setAdding] = useState(false);
  const { current, queue, listening, listeners } = music;

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (link.trim() === '' || adding) return;
    const sent = link.trim();
    setAdding(true);
    const refused = await music.control({ type: 'add', url: sent });
    setAdding(false);
    music.setError(refused);
    // Whatever was pasted in the meantime is the next one to add: keep it.
    if (!refused) setLink((typed) => (typed.trim() === sent ? '' : typed));
  };

  return (
    <div className="dock-column">
      <form className="dock-add" onSubmit={(event) => void add(event)}>
        <label htmlFor={linkId} className="sr-only">
          {t('music.linkLabel')}
        </label>
        <input
          ref={linkRef}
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
        <div className="dock-panel-volume">
          <span>{t('music.volume')}</span>
          <VolumeControl music={music} />
        </div>
      )}

      <h2 className="dock-heading">{t('music.nowPlaying')}</h2>
      {current ? (
        <div className="dock-track current">
          <Thumb track={current} className="dock-track-thumb" />
          <span className="dock-track-text">
            <span className="dock-ellipsis dock-track-title" title={music.currentName}>
              {music.currentName}
            </span>
            <span className="muted dock-ellipsis">
              {t('music.addedBy', { name: current.addedBy })}
            </span>
          </span>
          <button
            type="button"
            className="dock-button small danger-ghost"
            aria-label={t('music.deleteCurrent')}
            title={t('music.deleteCurrent')}
            onClick={() => void music.send({ type: 'remove', trackId: current.id })}
          >
            <TrashIcon />
          </button>
        </div>
      ) : (
        <p className="muted dock-empty">{t('music.nothing')}</p>
      )}

      <h2 className="dock-heading">
        {t('music.upNext')}
        {queue.length > 0 && <span className="dock-count">{queue.length}</span>}
      </h2>
      {queue.length === 0 ? (
        <p className="muted dock-empty">{t('music.queueEmpty')}</p>
      ) : (
        <ol className="dock-queue">
          {queue.map((track, index) => (
            <li key={track.id} className="dock-track">
              <span className="dock-track-index muted">{index + 1}</span>
              <Thumb track={track} className="dock-track-thumb" />
              <span className="dock-track-text">
                <span className="dock-ellipsis dock-track-title">{trackName(t, track)}</span>
                <span className="muted dock-ellipsis">
                  {t('music.addedBy', { name: track.addedBy })}
                </span>
              </span>
              <button
                type="button"
                className="dock-button small danger-ghost"
                aria-label={t('music.remove', { title: trackName(t, track) })}
                title={t('music.remove', { title: trackName(t, track) })}
                onClick={() => void music.send({ type: 'remove', trackId: track.id })}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ol>
      )}

      <p className="dock-footnote muted">
        <HeadphonesIcon />
        <span>
          {listeners.length > 0
            ? t('music.listenersTitle', { names: listeners.join(', ') })
            : t('music.nobodyListening')}
          {' · '}
          {t('music.autoStopHint')}
        </span>
      </p>
    </div>
  );
}
