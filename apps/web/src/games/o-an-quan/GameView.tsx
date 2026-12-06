import type { OAnQuanAction, OAnQuanView } from '@bgp/game-o-an-quan';
import { useMemo, useState, type CSSProperties } from 'react';
import { PlayerList } from '../../shared/components/PlayerList';
import { useLocale } from '../../shared/i18n/useT';
import { playerName, type GameViewProps } from '../types';
import { pebbles, tableLayout } from './layout';
import { useReplay, type ReplayFrame } from './replay';
import { O_AN_QUAN_TEXT } from './text';
import './o-an-quan.css';

interface PitProps {
  pit: number;
  dan: number;
  /** Set for a quan pit: which end it is at, and whether its quan is still there. */
  quan?: { side: 'left' | 'right'; present: boolean };
  label: string;
  style: CSSProperties;
  /** What the move being played out is doing to this pit right now. */
  acting?: ReplayFrame['kind'];
  mine?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}

function Pit({ pit, dan, quan, label, style, acting, mine, selected, onSelect }: PitProps) {
  const classes = ['oaq-pit', quan ? `oaq-quan-pit oaq-${quan.side}` : 'oaq-square'];
  if (mine) classes.push('oaq-mine');
  if (onSelect) classes.push('oaq-legal');
  if (selected) classes.push('oaq-selected');
  if (acting) classes.push(`oaq-${acting.toLowerCase()}`);

  const contents = (
    <>
      {quan?.present && <span className="oaq-quan-stone" aria-hidden="true" />}
      <span className="oaq-pebbles" aria-hidden="true">
        {pebbles(pit, dan).map((pebble, index) => (
          <span
            key={index}
            className={`oaq-pebble oaq-shade-${pebble.shade}`}
            style={{ left: `${pebble.x}%`, top: `${pebble.y}%` }}
          />
        ))}
      </span>
      <span className="oaq-count" aria-hidden="true">
        {dan > 0 ? dan : ''}
      </span>
    </>
  );

  if (quan) {
    return (
      <div className={classes.join(' ')} style={style} role="img" aria-label={label}>
        {contents}
      </div>
    );
  }
  return (
    <button
      type="button"
      className={classes.join(' ')}
      style={style}
      disabled={!onSelect}
      aria-label={label}
      aria-pressed={onSelect ? selected === true : undefined}
      onClick={onSelect}
    >
      {contents}
    </button>
  );
}

export function OAnQuanGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<OAnQuanView, OAnQuanAction>) {
  const view = message.state;
  const text = O_AN_QUAN_TEXT[useLocale()];
  const me = message.viewerPlayerId;
  const mySeat = me === null ? -1 : view.playerIds.indexOf(me);
  const layout = useMemo(
    () => tableLayout(view.cellsPerSide, mySeat === 1 ? 1 : 0),
    [view.cellsPerSide, mySeat],
  );

  const { frame, skip } = useReplay(
    view.lastMove,
    `${view.turn.number}:${view.phase}`,
    view.cellsPerSide,
  );
  const pits = frame?.pits ?? view.pits;
  const quan = frame?.quan ?? view.quan;

  const [picked, setPicked] = useState<number | null>(null);
  const canPlay = !disabled && frame === null;
  const legalPits = new Set(canPlay ? view.legalMoves.map((move) => move.pit) : []);
  const selected = picked !== null && legalPits.has(picked) ? picked : null;

  const sow = (direction: OAnQuanAction['direction']) => {
    if (selected === null) return;
    setPicked(null);
    sendAction({ type: 'SOW', pit: selected, direction });
  };

  const mine = new Set(mySeat === -1 ? [] : layout.bottom);
  const actingOn = (pit: number) => (frame?.pit === pit ? frame.kind : undefined);
  const square = (pit: number, row: number, column: number) => (
    <Pit
      key={pit}
      pit={pit}
      dan={pits[pit] ?? 0}
      label={mine.has(pit) ? text.yourSquare(pits[pit] ?? 0) : text.square(pits[pit] ?? 0)}
      style={{ gridRow: row, gridColumn: column + 2 }}
      acting={actingOn(pit)}
      mine={mine.has(pit)}
      selected={selected === pit}
      onSelect={
        legalPits.has(pit) ? () => setPicked((now) => (now === pit ? null : pit)) : undefined
      }
    />
  );
  const quanPit = (pit: number, side: 'left' | 'right') => {
    const present = quan[pit === 0 ? 0 : 1] === true;
    return (
      <Pit
        pit={pit}
        dan={pits[pit] ?? 0}
        quan={{ side, present }}
        label={text.quanPit(pits[pit] ?? 0, present)}
        style={{ gridRow: '1 / span 2', gridColumn: side === 'left' ? 1 : view.cellsPerSide + 2 }}
        acting={actingOn(pit)}
      />
    );
  };

  const winner = view.winnerPlayerIds[0];
  const status =
    view.phase === 'FINISHED'
      ? winner === undefined
        ? text.draw
        : winner === me
          ? text.youWon
          : text.won(playerName(players, winner))
      : view.turn.activePlayerId === me
        ? text.yourTurn
        : text.waiting(playerName(players, view.turn.activePlayerId));

  const last = view.lastMove;
  const lastMover = last ? playerName(players, last.playerId) : '';
  const lastLine =
    last === null
      ? null
      : last.capturedDan + last.capturedQuan > 0
        ? text.took(lastMover, last.capturedDan, last.capturedQuan)
        : text.tookNothing(lastMover);

  return (
    <div className="stack oaq">
      <PlayerList
        players={view.playerIds.map((playerId, seat) => ({
          id: playerId,
          name: playerName(players, playerId),
          isYou: playerId === me,
          isActive: view.phase === 'PLAYING' && view.turn.activePlayerId === playerId,
          detail: text.tally(
            view.scores[seat] ?? 0,
            view.capturedQuan[seat] ?? 0,
            view.borrowed[seat] ?? 0,
          ),
        }))}
      />
      <p className="oaq-status" role="status">
        {status}
        {view.endReason === 'TURN_LIMIT' && <span className="muted"> {text.turnLimit}</span>}
      </p>

      <div className="oaq-yard">
        <div
          className="oaq-board"
          style={{ '--oaq-cells': view.cellsPerSide } as CSSProperties}
          data-finished={view.phase === 'FINISHED' || undefined}
          role="group"
          aria-label={text.board}
        >
          {quanPit(layout.left, 'left')}
          {layout.top.map((pit, column) => square(pit, 1, column))}
          {layout.bottom.map((pit, column) => square(pit, 2, column))}
          {quanPit(layout.right, 'right')}
        </div>
      </div>

      {(view.phase === 'PLAYING' || frame !== null) && (
        <div className="oaq-controls" aria-live="polite">
          {frame !== null ? (
            <>
              <span>{text.sowing(playerName(players, frame.playerId), frame.hand)}</span>
              <button type="button" className="secondary" onClick={skip}>
                {text.skip}
              </button>
            </>
          ) : selected !== null ? (
            <>
              <span>{text.chosen(pits[selected] ?? 0)}</span>
              <button type="button" onClick={() => sow('cw')}>
                ← {text.sowLeft}
              </button>
              <button type="button" onClick={() => sow('ccw')}>
                {text.sowRight} →
              </button>
              <button type="button" className="secondary" onClick={() => setPicked(null)}>
                {text.cancel}
              </button>
            </>
          ) : legalPits.size > 0 ? (
            <span className="muted">{text.pickSquare}</span>
          ) : null}
        </div>
      )}

      {frame === null && lastLine !== null && (
        <p className="muted oaq-last">
          {lastLine}
          {last?.scatter
            ? ` ${text.refilled(playerName(players, last.scatter.playerId), last.scatter.borrowed)}`
            : null}
        </p>
      )}
      <p className="muted hint">
        {text.rule(view.quanValue, view.quanNonRule, view.quanNonMinDan)}
      </p>
    </div>
  );
}
