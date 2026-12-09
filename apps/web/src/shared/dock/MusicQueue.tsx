import type { MusicTrack } from '@bgp/shared-types';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useT } from '../i18n/useT';
import { ChevronIcon, GripIcon, ReplayIcon, TrashIcon } from './icons';
import type { MusicDock } from './MusicParts';
import { Thumb, trackName } from './music-track';
import { dropIndex, moveItem } from './queue-order';

interface Drag {
  trackId: string;
  from: number;
  to: number;
  pointerId: number;
  middles: number[];
}

/**
 * What plays next, in order. A row is dragged by its grip, by mouse or finger, or moved one place
 * with the arrow keys on it; the room sees the new order once the server has it.
 */
export function QueueList({ music }: { music: MusicDock }) {
  const t = useT();
  const listRef = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  /** The order this browser asked for, shown until the server's queue says otherwise. */
  const [asked, setAsked] = useState<{ basis: string; order: MusicTrack[] } | null>(null);
  const basis = music.queue.map((track) => track.id).join(',');
  const settled = asked && asked.basis === basis ? asked.order : music.queue;
  const shown = drag ? moveItem(settled, drag.from, drag.to) : settled;

  const move = (trackId: string, from: number, to: number) => {
    if (to === from || to < 0 || to >= settled.length) return;
    setAsked({ basis, order: moveItem(settled, from, to) });
    void music.send({ type: 'move', trackId, toIndex: to });
  };

  const start = (event: PointerEvent<HTMLButtonElement>, trackId: string, from: number) => {
    if (event.button !== 0) return;
    const rows = listRef.current?.querySelectorAll<HTMLElement>(':scope > li') ?? [];
    const middles = [...rows].map((row) => {
      const box = row.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ trackId, from, to: from, pointerId: event.pointerId, middles });
  };

  const follow = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const to = dropIndex(drag.middles, drag.from, event.clientY);
    if (to !== drag.to) setDrag({ ...drag, to });
  };

  const drop = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    setDrag(null);
    move(drag.trackId, drag.from, drag.to);
  };

  const nudge = (event: KeyboardEvent<HTMLButtonElement>, trackId: string, at: number) => {
    const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (by === 0) return;
    event.preventDefault();
    move(trackId, at, at + by);
  };

  if (shown.length === 0) return <p className="muted dock-empty">{t('music.queueEmpty')}</p>;

  return (
    <ol ref={listRef} className={drag ? 'dock-queue dragging' : 'dock-queue'}>
      {shown.map((track, index) => {
        const name = trackName(t, track);
        return (
          <li
            key={track.id}
            className={drag?.trackId === track.id ? 'dock-track lifted' : 'dock-track'}
          >
            <button
              type="button"
              className="dock-grip"
              aria-label={t('music.reorder', { title: name })}
              title={t('music.reorderHint')}
              onPointerDown={(event) => start(event, track.id, index)}
              onPointerMove={follow}
              onPointerUp={drop}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(event) => nudge(event, track.id, index)}
            >
              <GripIcon />
            </button>
            <span className="dock-track-index muted">{index + 1}</span>
            <Thumb track={track} className="dock-track-thumb" />
            <span className="dock-track-text">
              <span className="dock-ellipsis dock-track-title">{name}</span>
              <span className="muted dock-ellipsis">
                {t('music.addedBy', { name: track.addedBy })}
              </span>
            </span>
            <button
              type="button"
              className="dock-button small danger-ghost"
              aria-label={t('music.remove', { title: name })}
              title={t('music.remove', { title: name })}
              onClick={() => void music.send({ type: 'remove', trackId: track.id })}
            >
              <TrashIcon />
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** What has played, the latest first, each with a way to line it up again. */
export function HistoryList({ music }: { music: MusicDock }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { history } = music;
  if (history.length === 0) return null;

  return (
    <section className="dock-history">
      <h2 className="dock-heading">
        <button
          type="button"
          className="dock-heading-toggle"
          aria-expanded={open}
          onClick={() => setOpen((was) => !was)}
        >
          {t('music.history')}
          <span className="dock-count">{history.length}</span>
          <ChevronIcon up={open} />
        </button>
      </h2>
      {open && (
        <ol className="dock-queue">
          {history.map((track) => {
            const name = trackName(t, track);
            return (
              <li key={track.id} className="dock-track played">
                <Thumb track={track} className="dock-track-thumb" />
                <span className="dock-track-text">
                  <span className="dock-ellipsis dock-track-title">{name}</span>
                  <span className="muted dock-ellipsis">
                    {t('music.addedBy', { name: track.addedBy })}
                  </span>
                </span>
                <button
                  type="button"
                  className="dock-button small"
                  aria-label={t('music.replay', { title: name })}
                  title={t('music.replay', { title: name })}
                  onClick={() => void music.send({ type: 'replay', trackId: track.id })}
                >
                  <ReplayIcon />
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
