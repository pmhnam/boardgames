import type { GameDefinitionDto } from '@bgp/shared-types';
import { queryOptions } from '@tanstack/react-query';
import { api } from '../shared/api/http';

/** The list of games changes with a deploy or when an administrator edits it: no need to ask on every page. */
const GAMES_STALE_MS = 5 * 60_000;

/** One definition for every page that needs the games, so they share a single fetch. */
export const gamesQuery = queryOptions({
  queryKey: ['games'],
  queryFn: () => api<GameDefinitionDto[]>('GET', '/games'),
  staleTime: GAMES_STALE_MS,
});

/**
 * The games a new room can be opened with. Hidden ones stay in the full list so rooms and
 * matches already made with them keep their names; they are only left out of the pickers.
 */
export function offeredGames<T extends Pick<GameDefinitionDto, 'hidden'>>(
  games: readonly T[],
): T[] {
  return games.filter((game) => !game.hidden);
}
