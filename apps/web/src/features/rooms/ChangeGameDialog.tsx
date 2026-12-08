import type { ChangeRoomGameRequest, GameDefinitionDto, RoomDto } from '@bgp/shared-types';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../../shared/api/http';
import { IconBot, IconUsers } from '../../shared/components/icons';
import { errorText } from '../../shared/i18n/errors';
import { useT } from '../../shared/i18n/useT';
import { GameIcon } from '../lobby/GameIcon';
import { gameSwitchBlocker, type GameSwitchBlocker } from './room-actions';

interface Props {
  room: RoomDto;
  games: GameDefinitionDto[];
  onChanged(room: RoomDto): void;
  onClose(): void;
}

/**
 * The host picks another game for the same room and the same people. A game the room does not
 * fit (too many people, or computer players it cannot seat) can be picked to see why, but not
 * switched to. Mounted only while open; `onClose` is the cue to unmount it.
 */
export function ChangeGameDialog({ room, games, onChanged, onClose }: Props) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [picked, setPicked] = useState(room.gameType);

  const change = useMutation({
    mutationFn: (body: ChangeRoomGameRequest) =>
      api<RoomDto>('PUT', `/rooms/${room.id}/game`, body),
    onSuccess: (updated) => {
      onChanged(updated);
      close();
    },
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    // StrictMode runs this twice, and showModal() throws on a dialog that is already open.
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Through close(), not by unmounting, so the browser hands focus back to what opened it.
  const close = () => dialogRef.current?.close();

  // A hidden game cannot be switched to, but the room's own game stays listed as the current one.
  const listed = games.filter((game) => !game.hidden || game.gameType === room.gameType);
  const blockers = new Map<string, GameSwitchBlocker | null>(
    listed.map((game) => [game.gameType, gameSwitchBlocker(room, game)]),
  );
  const pickedGame = games.find((game) => game.gameType === picked);
  const pickedBlocker = blockers.get(picked) ?? null;
  const isCurrent = picked === room.gameType;

  const warning = (game: GameDefinitionDto, blocker: GameSwitchBlocker) =>
    blocker.kind === 'tooManyPlayers'
      ? t('roomPage.gameTooFew', {
          game: game.displayName,
          max: blocker.maxPlayers,
          count: blocker.players,
        })
      : t('roomPage.gameNoBots', { game: game.displayName });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (isCurrent || pickedBlocker) return;
    change.mutate({ gameType: picked });
  };

  return (
    <dialog
      ref={dialogRef}
      className="create-dialog change-game-dialog"
      aria-labelledby="change-game-title"
      onClose={onClose}
      onCancel={(event) => {
        if (change.isPending) event.preventDefault();
      }}
      onClick={(event) => {
        // The dialog has no padding, so a click on it and not on its contents is on the backdrop.
        if (event.target === event.currentTarget && !change.isPending) close();
      }}
    >
      <form className="create-dialog-body" onSubmit={submit}>
        <div>
          <h2 id="change-game-title">{t('roomPage.changeGameTitle')}</h2>
          <p className="muted hint">{t('roomPage.changeGameHint')}</p>
        </div>

        <fieldset className="change-game-list">
          <legend className="sr-only">{t('roomPage.changeGame')}</legend>
          {listed.map((game) => {
            const blocker = blockers.get(game.gameType) ?? null;
            const current = game.gameType === room.gameType;
            return (
              <label
                key={game.gameType}
                className={['change-game-option', blocker ? 'blocked' : null]
                  .filter(Boolean)
                  .join(' ')}
              >
                <input
                  type="radio"
                  name="game"
                  checked={picked === game.gameType}
                  onChange={() => {
                    change.reset();
                    setPicked(game.gameType);
                  }}
                />
                <GameIcon gameType={game.gameType} displayName={game.displayName} size="small" />
                <span className="change-game-text">
                  <strong>{game.displayName}</strong>
                  <span className="change-game-facts muted">
                    <span className={blocker?.kind === 'tooManyPlayers' ? 'warn' : undefined}>
                      <IconUsers />
                      {game.minPlayers === game.maxPlayers
                        ? t('players.exact', { count: game.minPlayers })
                        : t('players.range', { min: game.minPlayers, max: game.maxPlayers })}
                    </span>
                    {game.supportsBots && (
                      <span>
                        <IconBot />
                        {t('card.bots')}
                      </span>
                    )}
                  </span>
                </span>
                {current && <span className="chip">{t('roomPage.currentGame')}</span>}
              </label>
            );
          })}
        </fieldset>

        {pickedGame && pickedBlocker && (
          <p className="change-game-warning" role="alert">
            {warning(pickedGame, pickedBlocker)}
          </p>
        )}
        {change.isError && (
          <p className="error" role="alert">
            {errorText(t, change.error)}
          </p>
        )}

        <div className="create-dialog-actions">
          <button type="button" className="secondary" disabled={change.isPending} onClick={close}>
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={change.isPending || isCurrent || pickedBlocker !== null || !pickedGame}
          >
            {change.isPending
              ? t('roomPage.changingGame')
              : t('roomPage.changeGameConfirm', { game: pickedGame?.displayName ?? picked })}
          </button>
        </div>
      </form>
    </dialog>
  );
}
