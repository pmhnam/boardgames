import type { XepSoAction, XepSoTile, XepSoView } from '@bgp/game-xep-so';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Avatar } from '../../shared/components/Avatar';
import { useLocale } from '../../shared/i18n/useT';
import { useCountdown } from '../shared/useCountdown';
import { useSharedView } from '../shared/useSharedView';
import { playerName, type GameViewProps } from '../types';
import { Outcome } from './Outcome';
import { TileFace, tileLabel } from './TileFace';
import {
  canMoveTo,
  isOpenSet,
  laidTiles,
  moveTiles,
  standing,
  startDraft,
  tableToSend,
  wildValues,
  type Draft,
  type Target,
} from './draft';
import { arrangeRack, sortRack } from './rack-order';
import { XEP_SO_TEXT, type XepSoText } from './text';
import { useRackOrder } from './useRackOrder';
import { useSlide } from './useSlide';
import { dropName, useTileDrag } from './useTileDrag';
import './xep-so.css';

const NONE: ReadonlySet<string> = new Set();
const URGENT_MS = 10_000;
/**
 * How many tiles a tier of the rack holds. A fuller rack gets narrower tiles, so it keeps to two
 * tiers until they are as narrow as the stylesheet lets them be.
 */
const TIER_TILES = 10;

function lastMoveText(view: XepSoView, nameOf: (id: string) => string, text: XepSoText) {
  const move = view.lastMove;
  if (!move) return null;
  const name = nameOf(move.playerId);
  const what =
    move.type === 'PLAY'
      ? text.played(name, move.playedTileIds.length)
      : move.type === 'DRAW'
        ? text.drew(name)
        : text.passed(name);
  return move.timedOut ? `${text.timedOut} ${what}` : what;
}

export function XepSoGameView({
  message,
  players,
  sendAction,
  disabled,
  autoplay,
}: GameViewProps<XepSoView, XepSoAction>) {
  const view = useSharedView(message.state);
  const text = XEP_SO_TEXT[useLocale()];
  const viewerId = message.viewerPlayerId ?? null;
  const nameOf = (playerId: string) => playerName(players, playerId);
  const finished = view.phase === 'FINISHED';
  const { maxValue } = view;

  // Every step of the turn so far, the latest last. A new state from the server starts afresh;
  // a refused play leaves the tiles where the player put them.
  const [steps, setSteps] = useState<Draft[]>(() => [startDraft(view)]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(NONE);
  const [shownVersion, setShownVersion] = useState(message.version);
  const [order, setOrder] = useRackOrder(message.gameId);
  if (shownVersion !== message.version) {
    setShownVersion(message.version);
    const fresh = startDraft(view);
    setSteps([fresh]);
    // Others move while the viewer sorts their rack: what they picked there stays picked.
    setPicked(new Set([...picked].filter((id) => fresh.ownIds.has(id))));
  }
  const draft = steps[steps.length - 1] as Draft;
  const stand = useMemo(() => standing(draft, maxValue), [draft, maxValue]);
  const rack = useMemo(() => sortRack(draft.rack, order), [draft.rack, order]);

  const canAct = view.legal.play && !disabled;
  // Replay frames carry no server time. A past match has no clock to show, nor a rack to sort.
  const live = message.serverNow !== undefined;

  function move(ids: ReadonlySet<string>, target: Target) {
    if (!canAct || !canMoveTo(draft, ids, target)) return;
    setSteps([...steps, moveTiles(draft, ids, target, maxValue)]);
    setPicked(NONE);
  }

  /** The rack is the player's to arrange at any time, their turn or not. */
  function canArrange(ids: ReadonlySet<string>) {
    return live && [...ids].every((id) => draft.ownIds.has(id));
  }

  const drag = useTileDrag((ids, target, place) => {
    if (target === 'rack' && place !== null && canArrange(ids)) {
      setOrder(arrangeRack(draft, order, ids, place));
      if ([...ids].some((id) => picked.has(id))) setPicked(NONE);
    }
    move(ids, target);
  });

  // While tiles are held over the rack, the others make room where they would land.
  const landing =
    drag.dragging && drag.place !== null && canArrange(drag.dragging) ? drag.dragging : null;
  const comingBack = landing ? laidTiles(draft).filter((tile) => landing.has(tile.id)) : [];
  const onRack = [...rack, ...comingBack];
  const rackIds = (
    landing ? sortRack(onRack, arrangeRack(draft, order, landing, drag.place ?? 0)) : rack
  ).map((tile) => tile.id);
  const rackBox = useSlide(rackIds.join());

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPicked(NONE);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function act(action: XepSoAction) {
    setPicked(NONE);
    sendAction(action);
  }

  function toggle(id: string) {
    const next = new Set(picked);
    if (!next.delete(id)) next.add(id);
    setPicked(next);
  }

  /** A tap on a tile picks it up, or puts what is picked elsewhere into the set it lies in. */
  function tapTile(tile: XepSoTile, setKey: string | null) {
    if (drag.endsDrag()) return;
    const target = setKey === null ? null : { set: setKey };
    const set = draft.sets.find((candidate) => candidate.key === setKey);
    const fromElsewhere = [...picked].some((id) => !set?.tiles.some((t) => t.id === id));
    if (target && fromElsewhere) move(picked, target);
    else toggle(tile.id);
  }

  const inHand = drag.dragging ?? picked;
  const targetClass = (target: Target) => {
    if (!canAct || !canMoveTo(draft, inHand, target)) return '';
    return drag.over === dropName(target) ? ' target over' : ' target';
  };

  const drawn = view.lastMove?.drawnTileId ?? null;
  const justPlayed = new Set(view.lastMove?.playedTileIds);

  function renderTile(tile: XepSoTile, setKey: string | null, standsFor?: number) {
    const classes = ['xs-tile', tile.suit ?? 'wild'];
    if (picked.has(tile.id)) classes.push('picked');
    if (drag.dragging?.has(tile.id)) classes.push('lifted');
    if (setKey !== null && draft.ownIds.has(tile.id)) classes.push('laid');
    if (setKey !== null && justPlayed.has(tile.id)) classes.push('fresh');
    if (setKey === null && tile.id === drawn) classes.push('fresh');
    const label = tileLabel(tile, text, standsFor);
    const set = draft.sets.find((candidate) => candidate.key === setKey);
    const movable = setKey === null ? live : canAct && set !== undefined && isOpenSet(draft, set);
    // The tiles make room by `order` alone. Moving the held one in the page would end a touch.
    const style = setKey === null && landing ? { order: rackIds.indexOf(tile.id) } : undefined;
    return movable ? (
      <button
        key={tile.id}
        type="button"
        className={classes.join(' ')}
        style={style}
        data-tile={tile.id}
        aria-keyshortcuts={setKey === null ? 'ArrowLeft ArrowRight' : undefined}
        aria-label={label}
        aria-pressed={picked.has(tile.id)}
        onPointerDown={(event) =>
          drag.start(picked.has(tile.id) ? picked : new Set([tile.id]), event)
        }
        onClick={() => tapTile(tile, setKey)}
        onKeyDown={(event) => {
          const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          if (setKey !== null || step === 0) return;
          event.preventDefault();
          const place = Math.max(0, rackIds.indexOf(tile.id) + step);
          setOrder(arrangeRack(draft, order, new Set([tile.id]), place));
        }}
      >
        <TileFace tile={tile} standsFor={standsFor} />
      </button>
    ) : (
      <span key={tile.id} className={classes.join(' ')} role="img" aria-label={label}>
        <TileFace tile={tile} standsFor={standsFor} />
      </span>
    );
  }

  const left = useCountdown(live ? view.turnDeadline : null, message.serverNow);
  const totalMs = (view.turnSeconds ?? 0) * 1000;
  const seconds = left === null ? 0 : Math.ceil(left / 1000);

  const opening = view.me !== null && !view.me.opened;
  const enoughToOpen = !opening || stand.openingPoints >= view.openingPoints;
  const canPlay = canAct && stand.laid > 0 && stand.brokenKeys.size === 0 && enoughToOpen;
  const hint =
    picked.size > 0
      ? text.hintSelected(picked.size)
      : stand.brokenKeys.size > 0
        ? text.hintBroken(stand.brokenKeys.size)
        : stand.laid > 0
          ? enoughToOpen
            ? text.hintReady
            : text.hintOpening(stand.openingPoints, view.openingPoints)
          : opening
            ? view.openingPoints > 0
              ? text.hintOpen(view.openingPoints)
              : text.hintOpenAny
            : text.hintStart;
  const moveText = lastMoveText(view, nameOf, text);

  return (
    <div className={drag.dragging ? 'stack xep-so dragging' : 'stack xep-so'}>
      {finished && <Outcome view={view} viewerId={viewerId} nameOf={nameOf} text={text} />}

      <div className="xs-board">
        <ol className="xs-players">
          {view.players.map((player) => {
            const active = !finished && player.playerId === view.activePlayerId;
            const person = players.find((candidate) => candidate.playerId === player.playerId);
            return (
              <li key={player.playerId} className={active ? 'xs-player active' : 'xs-player'}>
                <Avatar
                  person={{
                    userId: person?.userId ?? player.playerId,
                    displayName: nameOf(player.playerId),
                    isBot: person?.botLevel != null,
                  }}
                />
                <span className="xs-player-text">
                  <span className="xs-player-name">
                    {nameOf(player.playerId)}
                    {player.playerId === viewerId && <span className="muted"> ★</span>}
                  </span>
                  <span className="muted">
                    {text.tiles(player.tileCount)}
                    {!player.opened && !finished && ` · ${text.notOpened}`}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>

        {!finished && (
          <div className={view.legal.play ? 'xs-status mine' : 'xs-status'}>
            <div className="xs-status-line">
              <strong role="status">
                {view.legal.play ? text.yourTurn : text.theirTurn(nameOf(view.activePlayerId))}
              </strong>
              <span className="muted">{moveText}</span>
              {left !== null && (
                <span
                  className={left <= URGENT_MS ? 'xs-seconds urgent' : 'xs-seconds'}
                  role="timer"
                  aria-label={text.secondsLeft(seconds)}
                >
                  {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
                </span>
              )}
            </div>
            {left !== null && totalMs > 0 && (
              <div
                className={left <= URGENT_MS ? 'xs-clock urgent' : 'xs-clock'}
                aria-hidden="true"
              >
                <div style={{ transform: `scaleX(${Math.min(1, left / totalMs)})` }} />
              </div>
            )}
          </div>
        )}

        <section className="xs-table" aria-label={text.table}>
          <div className={draft.sets.length === 0 ? 'xs-sets empty' : 'xs-sets'}>
            {draft.sets.length === 0 && <p>{text.emptyTable}</p>}
            {draft.sets.map((set) => {
              const wilds = wildValues(set.tiles, maxValue);
              const target: Target = { set: set.key };
              const locked = canAct && !isOpenSet(draft, set);
              return (
                <div
                  key={set.key}
                  className={[
                    'xs-set',
                    stand.brokenKeys.has(set.key) ? 'broken' : '',
                    locked ? 'locked' : '',
                    targetClass(target).trim(),
                  ].join(' ')}
                  data-drop={dropName(target)}
                  onClick={(event) => {
                    // Only the tray itself: its tiles answer for themselves.
                    if (event.target === event.currentTarget && !drag.endsDrag())
                      move(picked, target);
                  }}
                >
                  {set.tiles.map((tile) => renderTile(tile, set.key, wilds.get(tile.id)))}
                </div>
              );
            })}
            {canAct && (
              <button
                type="button"
                className={`xs-new${targetClass('new')}`}
                data-drop="new"
                disabled={inHand.size === 0}
                onClick={() => {
                  if (!drag.endsDrag()) move(picked, 'new');
                }}
              >
                + {text.newSet}
              </button>
            )}
          </div>
          <div className="xs-pool">
            {view.poolCount > 0 && (
              <span className="xs-pile" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
            <span className="muted">{text.pool(view.poolCount)}</span>
          </div>
        </section>

        {view.me && !finished && (
          <section
            className={`xs-rack${targetClass('rack')}`}
            aria-label={text.rack}
            data-drop="rack"
          >
            <div className="xs-rack-bar">
              <span className="xs-hint" role="status">
                {autoplay?.enabled
                  ? text.autoplayOn
                  : view.legal.play
                    ? hint
                    : typeof order === 'string'
                      ? text.hintArrange
                      : moveText}
              </span>
              <span className="xs-sort" role="group" aria-label={text.sortBy}>
                {(['suit', 'value'] as const).map((by) => (
                  <button
                    key={by}
                    type="button"
                    aria-pressed={order === by}
                    onClick={() => setOrder(by)}
                  >
                    {by === 'suit' ? text.bySuit : text.byValue}
                  </button>
                ))}
              </span>
            </div>
            <div className="xs-wood">
              <div
                className="xs-rack-tiles"
                ref={rackBox}
                // Counted as the turn began, so the tiles keep their size while some are laid.
                style={
                  {
                    '--xs-tier': Math.max(TIER_TILES, Math.ceil(draft.ownIds.size / 2)),
                  } as CSSProperties
                }
              >
                <span className="xs-engraved" aria-hidden="true">
                  Xếp Số
                </span>
                {onRack.map((tile) => renderTile(tile, null))}
              </div>
            </div>
            <div className="xs-actions">
              {view.legal.play && (
                <>
                  <button
                    type="button"
                    className="xs-play"
                    disabled={!canPlay}
                    onClick={() => act({ type: 'PLAY', table: tableToSend(draft) })}
                  >
                    {text.play(stand.laid)}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    // Tiles laid down would only come back to the rack: undo them first.
                    disabled={!canAct || stand.laid > 0}
                    onClick={() => act({ type: view.legal.draw ? 'DRAW' : 'PASS' })}
                  >
                    {view.legal.draw ? text.draw : text.pass}
                  </button>
                  {steps.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="secondary xs-step"
                        disabled={!canAct}
                        onClick={() => {
                          setSteps(steps.slice(0, -1));
                          setPicked(NONE);
                        }}
                      >
                        {text.undo}
                      </button>
                      <button
                        type="button"
                        className="secondary xs-step"
                        disabled={!canAct}
                        onClick={() => {
                          setSteps(steps.slice(0, 1));
                          setPicked(NONE);
                        }}
                      >
                        {text.reset}
                      </button>
                    </>
                  )}
                  {canAct && canMoveTo(draft, picked, 'rack') && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={() => move(picked, 'rack')}
                    >
                      {text.takeBack}
                    </button>
                  )}
                </>
              )}
              {autoplay && (
                <button
                  type="button"
                  className="secondary xs-autoplay"
                  aria-pressed={autoplay.enabled}
                  disabled={autoplay.pending || (!autoplay.enabled && disabled)}
                  onClick={autoplay.toggle}
                >
                  {autoplay.enabled ? text.autoplayStop : text.autoplay}
                </button>
              )}
            </div>
            {autoplay?.error && <p className="error">{autoplay.error}</p>}
          </section>
        )}
      </div>

      <details className="xs-rules">
        <summary>?</summary>
        <p className="muted">{text.rules(view.openingPoints)}</p>
      </details>

      {drag.dragging && (
        <div className="xs-ghost" ref={drag.ghost} aria-hidden="true">
          <div>
            {[...rack, ...draft.sets.flatMap((set) => set.tiles)]
              .filter((tile) => drag.dragging?.has(tile.id))
              .map((tile) => (
                <span key={tile.id} className={`xs-tile ${tile.suit ?? 'wild'}`}>
                  <TileFace tile={tile} />
                </span>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
