import type { TimSoAction, TimSoView } from '@bgp/game-tim-so';
import { useState, type CSSProperties } from 'react';
import { useLocale } from '../../shared/i18n/useT';
import { useSharedView } from '../shared/useSharedView';
import { playerName, type GameViewProps } from '../types';
import { scatter } from './scatter';
import { TIM_SO_TEXT } from './text';
import './tim-so.css';

/** Each seat's pen colour, by seat order. */
const SEAT_CLASSES = ['tim-seat-0', 'tim-seat-1', 'tim-seat-2', 'tim-seat-3'];

function seatClass(view: TimSoView, playerId: string): string {
  return SEAT_CLASSES[view.playerIds.indexOf(playerId)] ?? 'tim-seat-0';
}

/**
 * How a number is written on the sheet: tilted, sized and placed a little differently each, as by
 * hand. Decoration only, and read off the square and its number so that everyone sees the same sheet.
 */
function handwriting(index: number, value: number): CSSProperties {
  const tilt = (((value * 7) % 9) - 4) * 4;
  const size = [0.9, 1.05, 1.2, 1][(value * 5) % 4];
  const { dx, dy } = scatter(index, value);
  return {
    '--tim-tilt': `${tilt}deg`,
    '--tim-size': size,
    '--tim-dx': `${(dx * 100).toFixed(1)}%`,
    '--tim-dy': `${(dy * 100).toFixed(1)}%`,
  } as CSSProperties;
}

export function TimSoGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<TimSoView, TimSoAction>) {
  const view = useSharedView(message.state);
  const text = TIM_SO_TEXT[useLocale()];
  const viewerId = message.viewerPlayerId ?? null;
  const seated = viewerId !== null && view.playerIds.includes(viewerId);
  const playing = view.phase === 'PLAYING';
  const canTap = seated && playing;
  const nameOf = (playerId: string) => playerName(players, playerId);

  // The square last tapped in error: it shakes, and nothing is sent.
  const [missed, setMissed] = useState<number | null>(null);

  function tap(index: number, value: number) {
    // While a claim is in flight the next would be dropped anyway.
    if (!canTap || disabled) return;
    if (value === view.next) sendAction({ type: 'CLAIM', number: value });
    else setMissed(index);
  }

  const winners = view.winnerPlayerIds.map(nameOf).join(', ');
  const total = view.cells.length;
  const found = view.next === null ? total : view.next - 1;
  const rows = Math.ceil(total / view.columns);
  const lastClaim = view.lastClaim;

  return (
    <div className="stack tim-so">
      <div className="row wrap tim-bar">
        {view.next !== null && (
          <strong className={seated ? 'tim-target mine' : 'tim-target'} role="status">
            {seated ? text.find(view.next) : text.watching(view.next)}
          </strong>
        )}
        {playing && <span className="badge">{text.left(total - found)}</span>}
      </div>

      <ol className="tim-scores">
        {view.playerIds.map((playerId) => (
          <li
            key={playerId}
            className={[
              'tim-score',
              seatClass(view, playerId),
              !playing && view.winnerPlayerIds.includes(playerId) ? 'winner' : '',
            ].join(' ')}
          >
            <span className="tim-dot" aria-hidden="true" />
            <span className="tim-name">
              {nameOf(playerId)}
              {playerId === viewerId && <span className="muted"> ★</span>}
            </span>
            <strong className="tim-points">{text.numbers(view.scores[playerId] ?? 0)}</strong>
          </li>
        ))}
      </ol>

      {!playing && (
        <div className="tim-outcome" role="status">
          {view.winnerPlayerIds.length > 1 ? text.tie(winners) : text.winner(winners)}
        </div>
      )}

      <div
        className="tim-board"
        style={{ '--tim-columns': view.columns } as CSSProperties}
        role="grid"
        aria-rowcount={rows}
        aria-colcount={view.columns}
      >
        {view.cells.map((value, index) => {
          const owner = view.owners[value - 1] ?? null;
          const classes = ['tim-cell'];
          if (owner !== null) classes.push('claimed', seatClass(view, owner));
          if (lastClaim?.number === value) classes.push('just-claimed');
          if (missed === index) classes.push('missed');
          return (
            <button
              key={index}
              type="button"
              className={classes.join(' ')}
              style={handwriting(index, value)}
              disabled={!canTap || owner !== null}
              aria-label={
                owner === null ? text.cell(value) : text.cellClaimed(value, nameOf(owner))
              }
              onClick={() => tap(index, value)}
              onAnimationEnd={() => setMissed((current) => (current === index ? null : current))}
            >
              <span className="tim-number">{value}</span>
            </button>
          );
        })}
      </div>

      {lastClaim && playing && (
        <span className="muted">{text.claimed(nameOf(lastClaim.playerId), lastClaim.number)}</span>
      )}

      <p className="muted tim-rules">{text.rules}</p>
    </div>
  );
}
