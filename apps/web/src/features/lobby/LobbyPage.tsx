import {
  ClientEvents,
  ServerEvents,
  type GameDefinitionDto,
  type RoomDto,
} from '@bgp/shared-types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { gamesQuery, offeredGames } from '../../games/gamesQuery';
import { getGameUi } from '../../games/registry';
import { api } from '../../shared/api/http';
import { GamePieces } from '../../shared/components/GamePieces';
import { useT } from '../../shared/i18n/useT';
import { useSocket } from '../../shared/websocket/SocketProvider';
import { useAuthStore } from '../auth/auth.store';
import { ContinueSection } from './ContinueSection';
import { CreateRoomDialog } from './CreateRoomDialog';
import { GameCard } from './GameCard';
import { greetingKey } from './greeting';
import { JoinCodeForm } from './JoinCodeForm';
import { QuickJoin } from './QuickJoin';
import { RetryNotice } from './RetryNotice';
import { RoomList } from './RoomList';
import { partitionRooms, pickQuickJoin } from './rooms';
import './lobby.css';

/**
 * The server says when the room list has changed, so this is only the net under that: a notice
 * lost to a connection that dropped at the wrong moment is made up for within the minute.
 */
const ROOM_LIST_REFRESH_MS = 60_000;

const PLACEHOLDER_CARDS = [0, 1, 2, 3];

const isDemo = (game: GameDefinitionDto) => getGameUi(game.gameType)?.card?.demo === true;

/** Brings a part of the page into view, without the glide for someone who asked for less motion. */
function scrollToSection(id: 'games' | 'open-rooms') {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}

export function LobbyPage() {
  const t = useT();
  const user = useAuthStore((state) => state.session?.user);
  const [creating, setCreating] = useState<GameDefinitionDto | null>(null);
  /** The game the room list is narrowed to. */
  const [roomFilter, setRoomFilter] = useState<string | null>(null);
  // The hour the page was opened at: a greeting that changed under the reader would be odd.
  const [hour] = useState(() => new Date().getHours());
  const queryClient = useQueryClient();
  const socket = useSocket();

  const games = useQuery(gamesQuery);
  const rooms = useQuery({
    queryKey: ['rooms'],
    queryFn: () => api<RoomDto[]>('GET', '/rooms'),
    refetchInterval: ROOM_LIST_REFRESH_MS,
  });

  // Fetch the list again when told it changed. Subscribing on every `connect` covers reconnects;
  // coming back from one also fetches, for what changed while the connection was down.
  useEffect(() => {
    if (!socket) return;
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ['rooms'] });
    let subscribed = false;
    const subscribe = () => {
      socket.emit(ClientEvents.LobbyJoin);
      if (subscribed) refresh();
      subscribed = true;
    };
    socket.on('connect', subscribe);
    socket.on(ServerEvents.LobbyChanged, refresh);
    if (socket.connected) subscribe();

    return () => {
      socket.off('connect', subscribe);
      socket.off(ServerEvents.LobbyChanged, refresh);
      socket.emit(ClientEvents.LobbyLeave);
    };
  }, [socket, queryClient]);

  // The server's order, with the demos moved behind the games people came for.
  // Hidden games are not offered, but rooms already open with one still need its name.
  const allGames = useMemo(() => games.data ?? [], [games.data]);
  const gameList = useMemo(
    () => offeredGames(allGames).sort((a, b) => Number(isDemo(a)) - Number(isDemo(b))),
    [allGames],
  );
  const gameByType = useMemo(
    () => new Map(allGames.map((game) => [game.gameType, game])),
    [allGames],
  );
  const { mine, others } = useMemo(
    () => partitionRooms(rooms.data ?? [], allGames, user?.id),
    [rooms.data, allGames, user?.id],
  );
  const joinableByGame = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { room, standing } of others) {
      if (standing === 'joinable') counts.set(room.gameType, (counts.get(room.gameType) ?? 0) + 1);
    }
    return counts;
  }, [others]);
  const waitingRooms = others.filter((entry) => entry.standing === 'joinable').length;
  const quickJoin = useMemo(() => pickQuickJoin(others), [others]);
  const matchesInPlay = (rooms.data ?? []).filter((room) => room.status === 'in_match').length;

  return (
    <div className="lobby">
      <div className="lobby-hero">
        <div className="lobby-hero-text">
          <h1>{t(greetingKey(hour), { name: user?.displayName ?? '' })}</h1>
          <p className="lobby-hero-lead">{t('lobby.subtitle')}</p>
          {(waitingRooms > 0 || matchesInPlay > 0) && (
            <ul className="lobby-stats">
              {waitingRooms > 0 && (
                <li className="lobby-stat live">
                  <span className="live-dot" aria-hidden="true" />
                  {t('lobby.stat.waiting', { count: waitingRooms })}
                </li>
              )}
              {matchesInPlay > 0 && (
                <li className="lobby-stat">{t('lobby.stat.playing', { count: matchesInPlay })}</li>
              )}
            </ul>
          )}
          <div className="lobby-hero-actions">
            {quickJoin && <QuickJoin room={quickJoin} game={gameByType.get(quickJoin.gameType)} />}
            <JoinCodeForm />
          </div>
        </div>
        <div className="lobby-hero-art">
          <GamePieces />
        </div>
      </div>

      <ContinueSection rooms={mine} gameByType={gameByType} />

      <section id="games" className="lobby-section" aria-labelledby="games-title">
        <h2 id="games-title">
          {t('lobby.games')}
          {gameList.length > 0 && <span className="chip">{gameList.length}</span>}
        </h2>
        {games.isPending ? (
          <ul className="game-grid" aria-busy="true">
            {PLACEHOLDER_CARDS.map((card) => (
              <li key={card} className="game-card placeholder skeleton" aria-hidden="true" />
            ))}
          </ul>
        ) : games.isError ? (
          <RetryNotice error={games.error} onRetry={() => void games.refetch()} />
        ) : gameList.length === 0 ? (
          <p className="lobby-empty">{t('lobby.noGames')}</p>
        ) : (
          <ul className="game-grid">
            {gameList.map((game, index) => (
              <GameCard
                key={game.gameType}
                game={game}
                index={index}
                joinableRooms={joinableByGame.get(game.gameType) ?? 0}
                onCreate={() => setCreating(game)}
                onShowRooms={() => {
                  setRoomFilter(game.gameType);
                  scrollToSection('open-rooms');
                }}
              />
            ))}
          </ul>
        )}
      </section>

      <RoomList
        rooms={others}
        gameByType={gameByType}
        filter={roomFilter}
        onFilter={setRoomFilter}
        isPending={rooms.isPending}
        error={rooms.error}
        onRetry={() => void rooms.refetch()}
        onPickGame={() => scrollToSection('games')}
      />

      {creating && (
        <CreateRoomDialog
          key={creating.gameType}
          game={creating}
          onClose={() => setCreating(null)}
        />
      )}
    </div>
  );
}
