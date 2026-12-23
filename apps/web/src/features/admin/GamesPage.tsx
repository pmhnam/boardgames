import type {
  AdminGameDto,
  SetGameOrderRequest,
  UpdateGameListingRequest,
} from '@bgp/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { gamesQuery } from '../../games/gamesQuery';
import { gameTagline } from '../../games/gameTagline';
import { getGameUi } from '../../games/registry';
import { api } from '../../shared/api/http';
import { GripIcon } from '../../shared/dock/icons';
import { errorText } from '../../shared/i18n/errors';
import { useLocale, useT } from '../../shared/i18n/useT';
import { moveItem } from '../../shared/reorder/list-order';
import { useDragOrder } from '../../shared/reorder/useDragOrder';
import { GameIcon } from '../lobby/GameIcon';
import { RetryNotice } from '../lobby/RetryNotice';
import '../lobby/lobby.css';
import { adminGamesQuery } from './ConfigsPage';
import { GameEditDialog } from './GameEditDialog';

const ORDER_KEY = ['admin', 'game-order'];

/** What the lobby offers: which games, in what order, under what name, and with what help. */
export function GamesPage() {
  const t = useT();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const games = useQuery(adminGamesQuery);
  const [editing, setEditing] = useState<AdminGameDto | null>(null);

  const setList = (change: (list: AdminGameDto[]) => AdminGameDto[]) =>
    queryClient.setQueryData<AdminGameDto[]>(adminGamesQuery.queryKey, (list) =>
      list ? change(list) : list,
    );
  // This tab's lobby would otherwise keep the old list for minutes.
  const refreshLobby = () => void queryClient.invalidateQueries({ queryKey: gamesQuery.queryKey });

  const update = useMutation({
    mutationFn: ({ gameType, changes }: { gameType: string; changes: UpdateGameListingRequest }) =>
      api<AdminGameDto>('PATCH', `/admin/games/${gameType}`, changes),
    onSuccess: (updated) => {
      setList((list) => list.map((game) => (game.gameType === updated.gameType ? updated : game)));
      refreshLobby();
    },
  });

  const reorder = useMutation({
    mutationKey: ORDER_KEY,
    // One at a time, in the order they were made, so the last one is what the server keeps.
    scope: { id: ORDER_KEY.join('.') },
    mutationFn: (body: SetGameOrderRequest) =>
      api<AdminGameDto[]>('PUT', '/admin/games/order', body),
    onSuccess: (list) => {
      // With another move already on its way, this answer is older than what is on screen.
      if (queryClient.isMutating({ mutationKey: ORDER_KEY }) === 1) setList(() => list);
      refreshLobby();
    },
    onError: () => void games.refetch(),
  });

  const { listRef, draggedId, preview, gripProps } = useDragOrder((gameType, from, to) => {
    // From the list as it is now: a second key press can come before the first one is drawn.
    const list = queryClient.getQueryData<AdminGameDto[]>(adminGamesQuery.queryKey) ?? [];
    const at = list.findIndex((game) => game.gameType === gameType);
    const target = at + (to - from);
    if (at === -1 || target === at || target < 0 || target >= list.length) return;
    const moved = moveItem(list, at, target);
    setList(() => moved);
    reorder.mutate({ gameTypes: moved.map((game) => game.gameType) });
  });

  if (games.isLoading) return <p className="muted">{t('common.loading')}</p>;
  if (games.isError)
    return <RetryNotice error={games.error} onRetry={() => void games.refetch()} />;

  // The dialog shows its own failure, next to what was typed.
  const error = reorder.error ?? (editing ? null : update.error);

  return (
    <section className="card" aria-labelledby="admin-games-title">
      <h2 id="admin-games-title">{t('admin.tab.games')}</h2>
      <p className="muted admin-lead">{t('admin.games.lead')}</p>
      <p className="muted admin-lead">{t('admin.games.hint')}</p>
      {error && (
        <p className="error" role="alert">
          {errorText(t, error)}
        </p>
      )}
      <ol ref={listRef} className={draggedId ? 'admin-games dragging' : 'admin-games'}>
        {preview(games.data ?? []).map((game, index) => {
          const name = game.displayName;
          return (
            <li
              key={game.gameType}
              className={[
                'admin-game',
                game.hidden ? 'off' : null,
                draggedId === game.gameType ? 'lifted' : null,
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <button
                type="button"
                className="admin-grip"
                aria-label={t('admin.games.reorder', { game: name })}
                title={t('admin.games.reorderHint')}
                {...gripProps(game.gameType, index)}
              >
                <GripIcon />
              </button>
              <span className="admin-game-index muted">{index + 1}</span>
              <GameIcon gameType={game.gameType} displayName={name} />
              <div className="admin-game-text">
                <strong>{name}</strong>
                <span className="muted">{gameTagline(game, locale)}</span>
                {name !== game.defaultDisplayName && (
                  <span className="muted">
                    {t('admin.games.originalName', { name: game.defaultDisplayName })}
                  </span>
                )}
              </div>
              <div className="admin-game-controls">
                <Switch
                  label={t('admin.games.shown')}
                  name={t('admin.games.shownLabel', { game: name })}
                  checked={!game.hidden}
                  disabled={update.isPending}
                  onChange={(shown) =>
                    update.mutate({ gameType: game.gameType, changes: { hidden: !shown } })
                  }
                />
                {game.supportsBots && getGameUi(game.gameType)?.supportsAutoplay ? (
                  <Switch
                    label={t('admin.games.autoplay')}
                    name={t('admin.games.autoplayLabel', { game: name })}
                    checked={game.autoplayEnabled}
                    disabled={update.isPending}
                    onChange={(autoplayEnabled) =>
                      update.mutate({ gameType: game.gameType, changes: { autoplayEnabled } })
                    }
                  />
                ) : (
                  <span className="muted admin-switch">{t('admin.games.noAutoplay')}</span>
                )}
                <button
                  type="button"
                  className="secondary"
                  aria-label={t('admin.games.editLabel', { game: name })}
                  onClick={() => {
                    update.reset();
                    setEditing(game);
                  }}
                >
                  {t('admin.games.edit')}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      {editing && (
        <GameEditDialog
          key={editing.gameType}
          game={editing}
          onSave={(changes) => update.mutateAsync({ gameType: editing.gameType, changes })}
          onClose={() => {
            update.reset();
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}

function Switch({
  label,
  name,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  /** What it is called out of context, with the game in it. */
  name: string;
  checked: boolean;
  disabled: boolean;
  onChange(checked: boolean): void;
}) {
  return (
    <label className="admin-switch">
      <input
        type="checkbox"
        role="switch"
        aria-label={name}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}
