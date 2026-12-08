import type { AdminGameDto, SetGameHiddenRequest } from '@bgp/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { gamesQuery } from '../../games/gamesQuery';
import { api } from '../../shared/api/http';
import { errorText } from '../../shared/i18n/errors';
import { useLocale, useT } from '../../shared/i18n/useT';
import { RetryNotice } from '../lobby/RetryNotice';

export const adminGamesQuery = {
  queryKey: ['admin', 'games'],
  queryFn: () => api<AdminGameDto[]>('GET', '/admin/games'),
};

export function ConfigsPage() {
  const t = useT();
  const locale = useLocale();
  const games = useQuery(adminGamesQuery);
  const queryClient = useQueryClient();

  const setHidden = useMutation({
    mutationFn: ({ gameType, hidden }: { gameType: string } & SetGameHiddenRequest) =>
      api<AdminGameDto>('PUT', `/admin/games/${gameType}/hidden`, { hidden }),
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminGameDto[]>(adminGamesQuery.queryKey, (list) =>
        list?.map((game) => (game.gameType === updated.gameType ? updated : game)),
      );
      // This tab's lobby would otherwise keep the old list for minutes.
      void queryClient.invalidateQueries({ queryKey: gamesQuery.queryKey });
    },
  });

  if (games.isLoading) return <p className="muted">{t('common.loading')}</p>;
  if (games.isError)
    return <RetryNotice error={games.error} onRetry={() => void games.refetch()} />;

  return (
    <section className="card" aria-labelledby="admin-configs-title">
      <h2 id="admin-configs-title">{t('admin.tab.configs')}</h2>
      <p className="muted admin-lead">{t('admin.configs.lead')}</p>
      <p className="muted admin-lead">{t('admin.configs.visibilityHint')}</p>
      {setHidden.isError && (
        <p className="error" role="alert">
          {errorText(t, setHidden.error)}
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th scope="col">{t('admin.configs.game')}</th>
            <th scope="col">{t('admin.configs.current')}</th>
            <th scope="col">{t('admin.configs.publishedAt')}</th>
            <th scope="col">{t('admin.configs.engine')}</th>
            <th scope="col">{t('admin.configs.visibility')}</th>
          </tr>
        </thead>
        <tbody>
          {games.data?.map((game) => (
            <tr key={game.gameType}>
              <th scope="row">
                {/* The name is the way in, so it is reachable without scrolling the table. */}
                <Link to={`/admin/configs/${game.gameType}`}>{game.displayName}</Link>
              </th>
              <td>v{game.currentVersion}</td>
              <td>{new Date(game.currentPublishedAt).toLocaleString(locale)}</td>
              <td>v{game.engineVersion}</td>
              <td>
                <span className={game.hidden ? 'badge' : 'badge success'}>
                  {t(game.hidden ? 'admin.configs.hidden' : 'admin.configs.shown')}
                </span>{' '}
                <button
                  type="button"
                  className="secondary"
                  disabled={setHidden.isPending}
                  aria-label={t(
                    game.hidden ? 'admin.configs.showLabel' : 'admin.configs.hideLabel',
                    {
                      game: game.displayName,
                    },
                  )}
                  onClick={() =>
                    setHidden.mutate({ gameType: game.gameType, hidden: !game.hidden })
                  }
                >
                  {t(game.hidden ? 'admin.configs.show' : 'admin.configs.hide')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
