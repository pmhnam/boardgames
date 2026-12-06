import type { CapSoAction, CapSoView } from '@bgp/game-cap-so';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { TurnAlertOptions } from '../shared/turnAlerts';
import { useSharedView } from '../shared/useSharedView';
import { useTurnAlerts } from '../shared/useTurnAlerts';
import { playerName, type GameViewProps } from '../types';
import { CAP_SO_TEXT } from './text';
import './cap-so.css';

const TURN_ALERTS: Record<Locale, TurnAlertOptions> = {
  vi: { preferenceKey: 'cap-so', ...CAP_SO_TEXT.vi.alerts },
  en: { preferenceKey: 'cap-so', ...CAP_SO_TEXT.en.alerts },
};

/** Each seat's colour, by seat order. */
const SEAT_CLASSES = ['cap-seat-0', 'cap-seat-1', 'cap-seat-2', 'cap-seat-3'];

function seatClass(view: CapSoView, playerId: string): string {
  return SEAT_CLASSES[view.playerIds.indexOf(playerId)] ?? 'cap-seat-0';
}

export function CapSoGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<CapSoView, CapSoAction>) {
  const view = useSharedView(message.state);
  const locale = useLocale();
  const text = CAP_SO_TEXT[locale];
  const viewerId = message.viewerPlayerId ?? null;
  const seated = viewerId !== null && view.playerIds.includes(viewerId);
  const playing = view.phase === 'PLAYING';
  const myTurn = seated && playing && view.activePlayerId === viewerId;
  const canPick = myTurn && !disabled;
  const nameOf = (playerId: string) => playerName(players, playerId);

  const [selected, setSelected] = useState<number | null>(null);
  // A move by anyone, or a refused one coming back, starts the choice afresh.
  useEffect(() => setSelected(null), [view.moveCount, disabled]);

  const alerts = useTurnAlerts(
    {
      gameId: message.gameId,
      playerId: seated ? viewerId : null,
      number: view.moveCount,
      mine: myTurn,
    },
    TURN_ALERTS[locale],
  );

  // After an add, bring the new numbers into sight.
  const firstAdded = useRef<HTMLButtonElement | null>(null);
  const lastMove = view.lastMove;
  useEffect(() => {
    if (lastMove?.kind === 'ADD')
      firstAdded.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [lastMove]);

  function pick(index: number) {
    if (!canPick || view.cells[index] === null) return;
    if (selected === null) setSelected(index);
    else if (selected === index) setSelected(null);
    else {
      sendAction({ type: 'TAKE_PAIR', a: selected, b: index });
      setSelected(null);
    }
  }

  let status: string;
  if (!playing) status = '';
  else if (myTurn)
    status = view.mustAdd ? text.mustAdd : selected !== null ? text.pickSecond : text.yourTurn;
  else status = text.waiting(nameOf(view.activePlayerId));

  const moveNote =
    lastMove === null
      ? null
      : lastMove.kind === 'PAIR'
        ? text.tookPair(nameOf(lastMove.playerId))
        : text.added(nameOf(lastMove.playerId));

  const winners = view.winnerPlayerIds.map(nameOf).join(', ');
  const rows = Math.ceil(view.cells.length / view.columns);

  return (
    <div className="stack cap-so">
      <div className="row wrap cap-bar">
        {status && (
          <strong className={myTurn ? 'cap-status mine' : 'cap-status'} role="status">
            {status}
          </strong>
        )}
        <span className="badge">{text.addsLeft(view.addsLeft)}</span>
        {seated && (
          <button
            type="button"
            className="secondary"
            aria-pressed={alerts.sound}
            onClick={alerts.toggleSound}
          >
            {alerts.sound ? text.soundOn : text.soundOff}
          </button>
        )}
      </div>

      <ol className="cap-scores">
        {view.playerIds.map((playerId) => (
          <li
            key={playerId}
            className={[
              'cap-score',
              seatClass(view, playerId),
              playing && view.activePlayerId === playerId ? 'active' : '',
              !playing && view.winnerPlayerIds.includes(playerId) ? 'winner' : '',
            ].join(' ')}
          >
            <span className="cap-dot" aria-hidden="true" />
            <span className="cap-name">
              {nameOf(playerId)}
              {playerId === viewerId && <span className="muted"> ★</span>}
            </span>
            <strong className="cap-points">{text.pairs(view.scores[playerId] ?? 0)}</strong>
          </li>
        ))}
      </ol>

      {!playing && (
        <div className="cap-outcome" role="status">
          {view.winnerPlayerIds.length > 1 ? text.tie(winners) : text.winner(winners)}
        </div>
      )}

      <div className="cap-board-wrap">
        <div
          className="cap-board"
          style={{ '--cap-columns': view.columns } as CSSProperties}
          role="grid"
          aria-rowcount={rows}
          aria-colcount={view.columns}
        >
          {view.cells.map((cell, index) => {
            const row = Math.floor(index / view.columns) + 1;
            const col = (index % view.columns) + 1;
            const justPaired =
              lastMove?.kind === 'PAIR' && (lastMove.a === index || lastMove.b === index);
            const justAdded = lastMove?.kind === 'ADD' && index >= lastMove.from;
            const classes = ['cap-cell'];
            if (cell === null) classes.push('cleared');
            if (selected === index) classes.push('selected');
            if (justPaired) classes.push('just-paired', seatClass(view, lastMove.playerId));
            if (justAdded) classes.push('just-added');
            return (
              <button
                key={index}
                ref={lastMove?.kind === 'ADD' && index === lastMove.from ? firstAdded : undefined}
                type="button"
                className={classes.join(' ')}
                disabled={!canPick || cell === null}
                aria-pressed={selected === index}
                aria-label={cell === null ? text.cleared(row, col) : text.cell(cell, row, col)}
                onClick={() => pick(index)}
              >
                {cell}
              </button>
            );
          })}
        </div>
      </div>

      <div className="row wrap cap-actions">
        {seated && playing && (
          <button
            type="button"
            className={view.mustAdd && myTurn ? 'cap-add pulse' : 'cap-add'}
            disabled={!canPick || !view.canAdd}
            onClick={() => sendAction({ type: 'ADD_NUMBERS' })}
          >
            {view.addsLeft > 0 ? text.addButton(view.addsLeft) : text.noAddsLeft}
          </button>
        )}
        {moveNote && <span className="muted">{moveNote}</span>}
      </div>

      <p className="muted cap-rules">{text.rules}</p>
    </div>
  );
}
