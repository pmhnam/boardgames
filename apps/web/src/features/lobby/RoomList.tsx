import type { GameDefinitionDto } from '@bgp/shared-types';
import { useT } from '../../shared/i18n/useT';
import { GameIcon } from './GameIcon';
import { RetryNotice } from './RetryNotice';
import { RoomRow } from './RoomRow';
import { countRoomsByGame, filterRooms, type ListedRoom } from './rooms';

const PLACEHOLDER_ROWS = [0, 1, 2];

/** A table laid and nobody at it yet. Decoration for the empty list. */
function EmptyTable() {
  return (
    <svg className="lobby-empty-art" viewBox="0 0 160 96" aria-hidden="true" focusable="false">
      <ellipse className="empty-table-shadow" cx="80" cy="84" rx="58" ry="7" />
      <circle className="empty-table-chair" cx="26" cy="46" r="11" />
      <circle className="empty-table-chair" cx="134" cy="46" r="11" />
      <circle className="empty-table-chair" cx="56" cy="16" r="11" />
      <circle className="empty-table-chair" cx="104" cy="16" r="11" />
      <ellipse className="empty-table-top" cx="80" cy="50" rx="46" ry="27" />
      <g transform="rotate(-12 80 50)">
        <rect className="empty-table-die" x="68" y="38" width="24" height="24" rx="6.5" />
        <circle className="empty-table-pip" cx="74.5" cy="44.5" r="2.2" />
        <circle className="empty-table-pip" cx="80" cy="50" r="2.2" />
        <circle className="empty-table-pip" cx="85.5" cy="55.5" r="2.2" />
      </g>
    </svg>
  );
}

/** Other people's rooms, across every game: the ones with a free seat first. */
export function RoomList({
  rooms,
  gameByType,
  filter,
  onFilter,
  isPending,
  error,
  onRetry,
  onPickGame,
}: {
  rooms: ListedRoom[];
  gameByType: ReadonlyMap<string, GameDefinitionDto>;
  /** The game the list is narrowed to, or null for every game. */
  filter: string | null;
  onFilter(gameType: string | null): void;
  /** Nothing has loaded yet, which is not the same as there being no rooms. */
  isPending: boolean;
  error: unknown;
  onRetry(): void;
  /** Asked for from the empty list: the way to the first room is through a game. */
  onPickGame(): void;
}) {
  const t = useT();
  const counts = countRoomsByGame(rooms);
  const { active, shown } = filterRooms(rooms, filter);

  return (
    <section id="open-rooms" className="lobby-section" aria-labelledby="open-rooms-title">
      <h2 id="open-rooms-title">
        {t('lobby.openRooms')}
        {rooms.length > 0 && <span className="chip">{rooms.length}</span>}
      </h2>
      {/* A refresh that failed leaves the last list up, under the notice. */}
      {error !== null && <RetryNotice error={error} onRetry={onRetry} />}
      {/* Nothing to narrow down while every room is of the one game. */}
      {counts.size > 1 && (
        <div className="room-filter" role="group" aria-label={t('lobby.filter.label')}>
          <button
            type="button"
            className="filter-chip"
            aria-pressed={active === null}
            onClick={() => onFilter(null)}
          >
            {t('lobby.filter.all')}
            <span className="filter-chip-count">{rooms.length}</span>
          </button>
          {[...counts].map(([gameType, count]) => {
            const name = gameByType.get(gameType)?.displayName ?? gameType;
            return (
              <button
                key={gameType}
                type="button"
                className="filter-chip"
                aria-pressed={active === gameType}
                onClick={() => onFilter(gameType)}
              >
                <GameIcon gameType={gameType} displayName={name} size="small" />
                {name}
                <span className="filter-chip-count">{count}</span>
              </button>
            );
          })}
        </div>
      )}
      {isPending ? (
        <ul className="room-rows" aria-busy="true">
          {PLACEHOLDER_ROWS.map((row) => (
            <li key={row} className="room-row" aria-hidden="true">
              <span className="game-icon skeleton" />
              <div className="room-row-main">
                <span className="skeleton skeleton-line" />
                <span className="skeleton skeleton-line short" />
              </div>
            </li>
          ))}
        </ul>
      ) : shown.length > 0 ? (
        <ul className="room-rows">
          {shown.map((entry) => (
            <RoomRow key={entry.room.id} entry={entry} game={gameByType.get(entry.room.gameType)} />
          ))}
        </ul>
      ) : (
        error === null && (
          <div className="lobby-empty rich">
            <EmptyTable />
            <strong>{t('lobby.noRooms.title')}</strong>
            <p>{t('lobby.noRooms')}</p>
            <button type="button" className="secondary" onClick={onPickGame}>
              {t('lobby.noRooms.cta')}
            </button>
          </div>
        )
      )}
    </section>
  );
}
