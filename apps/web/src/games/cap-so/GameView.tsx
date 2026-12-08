import type { CapSoAction, CapSoView } from '@bgp/game-cap-so';
import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { TurnAlertOptions } from '../shared/turnAlerts';
import { useSharedView } from '../shared/useSharedView';
import { useTurnAlerts } from '../shared/useTurnAlerts';
import { playerName, type GameViewProps } from '../types';
import { Board } from './Board';
import { FinalScores, Scoreboard } from './Scoreboard';
import { CAP_SO_TEXT } from './text';
import './cap-so.css';

const TURN_ALERTS: Record<Locale, TurnAlertOptions> = {
  vi: { preferenceKey: 'cap-so', ...CAP_SO_TEXT.vi.alerts },
  en: { preferenceKey: 'cap-so', ...CAP_SO_TEXT.en.alerts },
};

/** How long a refused pair shakes before it settles. */
const REFUSED_MS = 650;

export function CapSoGameView({
  message,
  players,
  sendAction,
  disabled,
  actionError,
  autoplay,
}: GameViewProps<CapSoView, CapSoAction>) {
  const view = useSharedView(message.state);
  const locale = useLocale();
  const text = CAP_SO_TEXT[locale];
  const viewerId = message.viewerPlayerId ?? null;
  const seated = viewerId !== null && view.playerIds.includes(viewerId);
  const playing = view.phase === 'PLAYING';
  const myTurn = seated && playing && view.activePlayerId === viewerId;
  /** The server's bot is playing this seat for the viewer. */
  const botPlaying = autoplay?.enabled === true;
  const canPick = myTurn && !disabled;
  const nameOf = (playerId: string) => playerName(players, playerId);

  const [selected, setSelected] = useState<number | null>(null);
  // A move by anyone, or a refused one coming back, starts the choice afresh.
  useEffect(() => setSelected(null), [view.moveCount, disabled]);

  // The pair last sent, so a refusal can point at the two numbers it was about.
  const attempt = useRef<{ a: number; b: number; moveCount: number } | null>(null);
  const [refused, setRefused] = useState<{ a: number; b: number; key: number } | null>(null);
  useEffect(() => {
    const tried = attempt.current;
    attempt.current = null;
    if (!actionError || !tried || tried.moveCount !== view.moveCount) return;
    setRefused((last) => ({ a: tried.a, b: tried.b, key: (last?.key ?? 0) + 1 }));
    const timer = setTimeout(() => setRefused(null), REFUSED_MS);
    return () => clearTimeout(timer);
    // Only a new refusal shakes; the board moving on is not one.
  }, [actionError]);

  const alerts = useTurnAlerts(
    {
      gameId: message.gameId,
      playerId: seated ? viewerId : null,
      number: view.moveCount,
      mine: myTurn && !botPlaying,
    },
    TURN_ALERTS[locale],
  );

  const [rulesOpen, setRulesOpen] = useState(view.moveCount === 0);

  function pick(index: number) {
    if (!canPick || view.cells[index] === null) return;
    if (selected === null) setSelected(index);
    else if (selected === index) setSelected(null);
    else {
      attempt.current = { a: selected, b: index, moveCount: view.moveCount };
      setRefused(null);
      sendAction({ type: 'TAKE_PAIR', a: selected, b: index });
      setSelected(null);
    }
  }

  function add() {
    attempt.current = null;
    sendAction({ type: 'ADD_NUMBERS' });
  }

  let status: string;
  if (!playing) status = '';
  else if (myTurn && botPlaying) status = text.botPlaying;
  else if (myTurn)
    status = view.mustAdd ? text.mustAdd : selected !== null ? text.pickSecond : text.yourTurn;
  else status = text.waiting(nameOf(view.activePlayerId));

  const lastMove = view.lastMove;
  const moveNote =
    lastMove === null
      ? null
      : lastMove.kind === 'PAIR'
        ? text.tookPair(nameOf(lastMove.playerId))
        : text.added(nameOf(lastMove.playerId));

  return (
    <div className="stack cap-so">
      {playing ? (
        <Scoreboard view={view} viewerId={viewerId} nameOf={nameOf} text={text} />
      ) : (
        <FinalScores view={view} viewerId={viewerId} nameOf={nameOf} text={text} />
      )}

      <Board
        view={view}
        text={text}
        canPick={canPick}
        selected={selected}
        refused={refused}
        onPick={pick}
        onCancel={() => setSelected(null)}
      />

      {playing && (
        <div className={myTurn ? 'cap-dock mine' : 'cap-dock'}>
          <div className="cap-dock-text">
            <strong className="cap-status" role="status">
              {status}
            </strong>
            {moveNote && <span className="cap-move-note">{moveNote}</span>}
            {autoplay?.error && <span className="error cap-move-note">{autoplay.error}</span>}
          </div>
          {seated ? (
            <>
              {autoplay && (
                <button
                  type="button"
                  className="secondary"
                  aria-pressed={autoplay.enabled}
                  disabled={autoplay.pending || (!autoplay.enabled && disabled)}
                  onClick={autoplay.toggle}
                >
                  {autoplay.pending
                    ? text.autoplayPending
                    : autoplay.enabled
                      ? text.autoplayOff
                      : text.autoplayOn}
                </button>
              )}
              <button
                type="button"
                className="secondary cap-sound"
                aria-pressed={alerts.sound}
                aria-label={alerts.sound ? text.soundOn : text.soundOff}
                title={alerts.sound ? text.soundOn : text.soundOff}
                onClick={alerts.toggleSound}
              >
                {alerts.sound ? '🔔' : '🔕'}
              </button>
              <button
                type="button"
                className={view.mustAdd && myTurn ? 'cap-add pulse' : 'cap-add'}
                disabled={!canPick || !view.canAdd}
                onClick={add}
              >
                {view.addsLeft > 0 ? text.addButton(view.addsLeft) : text.noAddsLeft}
              </button>
            </>
          ) : (
            // The add button says how many are left; those watching get it here.
            <span className="badge">{text.addsLeft(view.addsLeft)}</span>
          )}
        </div>
      )}

      <details
        className="cap-rules"
        open={rulesOpen}
        onToggle={(event) => setRulesOpen(event.currentTarget.open)}
      >
        <summary>{text.howToPlay}</summary>
        <p className="muted">{text.rules}</p>
      </details>
    </div>
  );
}
