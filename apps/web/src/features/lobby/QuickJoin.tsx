import type { GameDefinitionDto, RoomDto } from '@bgp/shared-types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { AvatarStack } from '../../shared/components/Avatar';
import { IconArrowRight, IconBolt } from '../../shared/components/icons';
import { errorText } from '../../shared/i18n/errors';
import { useT } from '../../shared/i18n/useT';
import { joinRoom } from '../rooms/joinRoom';
import { roomFaces, roomHostLine } from './RoomRow';

/** One press into the table that is closest to starting, for someone who just wants to play. */
export function QuickJoin({ room, game }: { room: RoomDto; game: GameDefinitionDto | undefined }) {
  const t = useT();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const join = useMutation({
    mutationFn: () => joinRoom(room.id),
    onSuccess: (joined) => navigate(`/rooms/${joined.id}`),
    // Full, or started: the list this room came from is out of date.
    onError: () => void queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  });

  const gameName = game?.displayName ?? room.gameType;
  const seats = game
    ? t('room.seats', { count: room.members.length, max: game.maxPlayers })
    : String(room.members.length);

  return (
    <div className="quick-join">
      <button
        type="button"
        className="quick-join-button"
        disabled={join.isPending}
        aria-label={`${t('lobby.quickJoin')}: ${gameName}, ${roomHostLine(t, room)}, ${seats}`}
        onClick={() => join.mutate()}
      >
        <span className="quick-join-bolt">
          <IconBolt />
        </span>
        <span className="quick-join-text">
          <strong>{join.isPending ? t('room.joining') : t('lobby.quickJoin')}</strong>
          <span>
            {gameName} · {seats}
          </span>
        </span>
        <AvatarStack people={roomFaces(room)} max={3} />
        <span className="quick-join-arrow">
          <IconArrowRight />
        </span>
      </button>
      {join.isError && (
        <p className="error" role="alert">
          {errorText(t, join.error)}
        </p>
      )}
    </div>
  );
}
