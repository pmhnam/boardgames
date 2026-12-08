import type { CaroAction, CaroView } from '@bgp/game-caro';
import { useState, type CSSProperties } from 'react';
import { useLocale } from '../../shared/i18n/useT';
import { PlayerList } from '../../shared/components/PlayerList';
import { playerName, type GameViewProps } from '../types';
import { CARO_TEXT } from './text';
import './caro.css';

type Mark = 'X' | 'O';

function markOf(view: CaroView, playerId: string): Mark {
  return playerId === view.startingPlayerId ? 'X' : 'O';
}

export function CaroGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<CaroView, CaroAction>) {
  const view = message.state;
  const text = CARO_TEXT[useLocale()];
  const me = message.viewerPlayerId;
  const key = (row: number, col: number) => row * view.size + col;
  const legal = new Set(view.legalPositions.map((position) => key(position.row, position.col)));
  const winning = new Set(
    (view.winningLine ?? []).map((position) => key(position.row, position.col)),
  );
  const last = view.lastMove ? key(view.lastMove.position.row, view.lastMove.position.col) : -1;
  const counts = new Map<string, number>();
  for (const cell of view.cells) if (cell !== null) counts.set(cell, (counts.get(cell) ?? 0) + 1);

  // Resigning takes a second click, so a stray tap does not throw the match away.
  const [confirming, setConfirming] = useState(false);
  const canResign = view.canResign && !disabled;

  const winner = view.winnerPlayerIds[0];
  const resigned = view.resignedPlayerId;
  const status =
    view.phase === 'FINISHED'
      ? resigned !== null && winner !== undefined
        ? resigned === me
          ? text.youResigned(playerName(players, winner))
          : me === winner
            ? text.resigned(playerName(players, resigned))
            : text.resignedWatching(playerName(players, resigned), playerName(players, winner))
        : winner === undefined
          ? text.draw
          : winner === me
            ? text.youWon
            : text.won(playerName(players, winner))
      : view.turn.activePlayerId === me
        ? text.yourTurn
        : text.waiting(playerName(players, view.turn.activePlayerId));

  return (
    <div className="stack caro">
      <PlayerList
        players={view.playerIds.map((playerId) => ({
          id: playerId,
          name: `${markOf(view, playerId)} · ${playerName(players, playerId)}`,
          isYou: playerId === me,
          isActive: view.phase === 'PLAYING' && view.turn.activePlayerId === playerId,
          detail: text.stones(counts.get(playerId) ?? 0),
        }))}
      />
      <p className="caro-status" role="status">
        {status}
      </p>
      <div className="caro-paper">
        <div
          className="caro-board"
          style={{ '--caro-size': view.size } as CSSProperties}
          data-finished={view.phase === 'FINISHED' || undefined}
        >
          {view.cells.map((cell, index) => {
            const row = Math.floor(index / view.size);
            const col = index % view.size;
            const mark = cell === null ? null : markOf(view, cell);
            const classes = ['caro-cell'];
            if (mark) classes.push(`caro-${mark.toLowerCase()}`);
            if (legal.has(index)) classes.push('caro-legal');
            if (index === last) classes.push('caro-last');
            if (winning.has(index)) classes.push('caro-win');
            return (
              <button
                key={index}
                type="button"
                className={classes.join(' ')}
                disabled={disabled || !legal.has(index)}
                aria-label={`${text.cell(row + 1, col + 1)}${mark ? `: ${mark}` : ''}`}
                onClick={() => sendAction({ type: 'PLACE_STONE', position: { row, col } })}
              >
                {mark}
              </button>
            );
          })}
        </div>
      </div>
      {canResign && (
        <div className="row wrap caro-resign">
          {confirming ? (
            <>
              <span className="muted">{text.resignAsk}</span>
              <button
                type="button"
                className="danger"
                onClick={() => {
                  setConfirming(false);
                  sendAction({ type: 'RESIGN' });
                }}
              >
                {text.resignConfirm}
              </button>
              <button type="button" className="secondary" onClick={() => setConfirming(false)}>
                {text.resignCancel}
              </button>
            </>
          ) : (
            <button type="button" className="secondary" onClick={() => setConfirming(true)}>
              {text.resign}
            </button>
          )}
        </div>
      )}
      <p className="muted hint">{text.rule(view.winLength, view.blockedEndsRule)}</p>
    </div>
  );
}
