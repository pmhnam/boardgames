import type { BotLevel, GameDefinitionDto, RoomDto, RoomMemberDto } from '@bgp/shared-types';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Avatar } from '../../shared/components/Avatar';
import { IconCheck, IconClose, IconCrown, IconPlus } from '../../shared/components/icons';
import { useT } from '../../shared/i18n/useT';
import type { MessageKey } from '../../shared/i18n/vi';
import { Confetti } from './Confetti';
import { emptySeats } from './room-actions';
import { tableSpots } from './table-spots';

export const BOT_LEVEL_KEYS: Record<BotLevel, MessageKey> = {
  easy: 'botLevel.easy',
  normal: 'botLevel.normal',
  hard: 'botLevel.hard',
};

/** Above this line of the ring a seat's name goes over its face, to stay off the cloth. */
const FAR_SIDE = 45;

/** How closely the seats are packed, which the stylesheet sizes them by. */
function density(seats: number): 'roomy' | 'cosy' | 'tight' {
  if (seats <= 6) return 'roomy';
  return seats <= 10 ? 'cosy' : 'tight';
}

/**
 * The room as a table seen from above: everyone who is in, the chairs still free, and in the
 * middle how close the table is to playing. Where there is no room for a table it is a list
 * of the same seats; the stylesheet decides which.
 */
export function RoomTable({
  room,
  game,
  icon,
  userId,
  startable,
  emptySeatLabel,
  onEmptySeat,
  onRemoveBot,
  removingBot,
  onKick,
}: {
  room: RoomDto;
  game: GameDefinitionDto | undefined;
  /** What stands for the game in the middle of the table. */
  icon: string;
  userId: string | undefined;
  /** Nothing is left to wait for: the host can start. */
  startable: boolean;
  /** What pressing an empty chair does, for those who cannot see where it is. */
  emptySeatLabel: string;
  onEmptySeat(): void;
  onRemoveBot(botUserId: string): void;
  removingBot: boolean;
  onKick(member: RoomMemberDto): void;
}) {
  const t = useT();
  const isOpen = room.status === 'open';
  const isHost = room.hostUserId === userId;
  const empty = isOpen ? emptySeats(room, game) : { required: 0, optional: 0, more: 0 };
  const seats = room.members.length + empty.required + empty.optional;
  // The viewer sits nearest the reader, as at a real table.
  const spots = tableSpots(
    seats,
    room.members.findIndex((member) => member.userId === userId),
  );
  const spotStyle = (index: number) =>
    ({ '--x': `${spots[index]?.x ?? 50}%`, '--y': `${spots[index]?.y ?? 50}%` }) as CSSProperties;
  const side = (index: number) => ((spots[index]?.y ?? 50) < FAR_SIDE ? 'far' : 'near');
  const readyCount = room.members.filter((member) => member.status === 'ready').length;

  // Paper is thrown when the table becomes ready, not when the page opens on one that is.
  const wasStartable = useRef<boolean | null>(null);
  const [bursts, setBursts] = useState(0);
  useEffect(() => {
    if (wasStartable.current === false && startable) setBursts((count) => count + 1);
    wasStartable.current = startable;
  }, [startable]);

  return (
    <div className="room-table-wrap">
      <div
        className={startable ? 'room-table go' : 'room-table'}
        data-density={density(seats)}
        style={
          {
            '--ready': isOpen && room.members.length > 0 ? readyCount / room.members.length : 0,
          } as CSSProperties
        }
      >
        <div className="room-table-top">
          <span className="room-table-icon" aria-hidden="true">
            {icon}
          </span>
          {isOpen ? (
            <p className="room-table-status">
              {startable
                ? t('roomPage.allReady')
                : t('roomPage.readyCount', { count: readyCount, total: room.members.length })}
            </p>
          ) : (
            <p className="room-table-status">{t('room.playing')}</p>
          )}
        </div>
        {bursts > 0 && <Confetti key={bursts} />}

        <ul className="seat-ring">
          {room.members.map((member, index) => {
            const isYou = member.userId === userId;
            const isReady = member.status === 'ready';
            const isBot = member.botLevel !== null;
            const isRoomHost = member.userId === room.hostUserId;
            const className = ['seat', isOpen && isReady ? 'ready' : null, isYou ? 'you' : null]
              .filter(Boolean)
              .join(' ');
            return (
              <li
                key={member.userId}
                className={className}
                data-side={side(index)}
                style={spotStyle(index)}
              >
                <span className="seat-face">
                  <Avatar
                    person={{ userId: member.userId, displayName: member.displayName, isBot }}
                    size="large"
                  />
                  {isRoomHost && (
                    <span className="seat-crown" aria-hidden="true">
                      <IconCrown />
                    </span>
                  )}
                  {isOpen && (
                    <span className={isReady ? 'seat-mark ready' : 'seat-mark'} aria-hidden="true">
                      {isReady ? (
                        <IconCheck />
                      ) : (
                        <span className="seat-dots">
                          <i />
                          <i />
                          <i />
                        </span>
                      )}
                    </span>
                  )}
                </span>
                <div className="seat-text">
                  <span className="seat-name" title={member.displayName}>
                    <span className="seat-name-text">{member.displayName}</span>
                    {isYou && <span className="seat-you">{t('common.you')}</span>}
                  </span>
                  <span className="seat-meta">
                    {isRoomHost && <span className="badge host">{t('roomPage.host')}</span>}
                    {member.botLevel && (
                      <span className="seat-bot">
                        {t('roomPage.computer', { level: t(BOT_LEVEL_KEYS[member.botLevel]) })}
                      </span>
                    )}
                    {isOpen && (
                      <span className={isReady ? 'seat-status ready' : 'seat-status'}>
                        {isReady ? t('roomPage.ready') : t('roomPage.notReady')}
                      </span>
                    )}
                  </span>
                </div>
                {isBot && isHost && isOpen && (
                  <button
                    type="button"
                    className="seat-remove"
                    title={t('roomPage.removeBot')}
                    aria-label={`${t('roomPage.removeBot')}: ${member.displayName}`}
                    disabled={removingBot}
                    onClick={() => onRemoveBot(member.userId)}
                  >
                    <IconClose />
                  </button>
                )}
                {!isBot && !isYou && isHost && isOpen && (
                  <button
                    type="button"
                    className="seat-remove"
                    title={t('roomPage.kick')}
                    aria-label={`${t('roomPage.kick')}: ${member.displayName}`}
                    onClick={() => onKick(member)}
                  >
                    <IconClose />
                  </button>
                )}
              </li>
            );
          })}
          {Array.from({ length: empty.required + empty.optional }, (_, index) => {
            const needed = index < empty.required;
            return (
              <li
                key={`empty-${index}`}
                className={needed ? 'seat empty needed' : 'seat empty'}
                data-side={side(room.members.length + index)}
                style={spotStyle(room.members.length + index)}
              >
                {/* A chair is something to take, or to offer: pressing it does one of those. */}
                <button
                  type="button"
                  className="seat-chair"
                  aria-label={emptySeatLabel}
                  title={emptySeatLabel}
                  onClick={onEmptySeat}
                >
                  <span className="seat-face">
                    <span className="avatar large empty">
                      <IconPlus />
                    </span>
                  </span>
                  <span className="seat-text">
                    <span className="seat-name">
                      <span className="seat-name-text">{t('roomPage.emptySeat')}</span>
                    </span>
                    <span className="seat-meta">
                      <span className="seat-status">
                        {needed ? t('roomPage.seatNeeded') : t('roomPage.seatOpen')}
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {empty.more > 0 && (
        <p className="muted hint room-more-seats">
          {t('roomPage.moreSeats', { count: empty.more })}
        </p>
      )}
    </div>
  );
}
