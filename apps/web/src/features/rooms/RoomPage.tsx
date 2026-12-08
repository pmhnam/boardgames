import {
  type AddBotRequest,
  type UpdateRoomSettingsRequest,
  type BotLevel,
  ClientEvents,
  ServerEvents,
  type GameStartedMessage,
  type RoomDto,
  type RoomMemberDto,
  type SetReadyRequest,
  type StartRoomResponse,
} from '@bgp/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { gamesQuery } from '../../games/gamesQuery';
import { getGameUi } from '../../games/registry';
import { useGameConfig } from '../../games/useGameConfig';
import { api } from '../../shared/api/http';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBot,
  IconCheck,
  IconCopy,
  IconGlobe,
  IconLock,
  IconPlus,
  IconShare,
} from '../../shared/components/icons';
import { errorText } from '../../shared/i18n/errors';
import { useLocale, useT } from '../../shared/i18n/useT';
import { useDocumentTitle } from '../../shared/useDocumentTitle';
import { useMusicRoom } from '../../shared/music/MusicProvider';
import { useVoiceRoom } from '../../shared/voice/VoiceProvider';
import { useSocket } from '../../shared/websocket/SocketProvider';
import { useAuthStore } from '../auth/auth.store';
import { gameHueStyle, gameInitial } from '../lobby/GameIcon';
import '../lobby/lobby.css';
import { ChangeGameDialog } from './ChangeGameDialog';
import { askRematch, hasFromMatch, primaryAction, startBlocker } from './room-actions';
import { BOT_LEVEL_KEYS, RoomTable } from './RoomTable';
import './room.css';

const BOT_LEVELS: BotLevel[] = ['easy', 'normal', 'hard'];

/** How long the page says a copy worked. */
const COPIED_FOR_MS = 2000;

/** The colour of a room whose game has none of its own. */
const DEFAULT_HUE = 222;

/** What was last copied, or that copying did not work. */
type CopyState = 'idle' | 'code' | 'link' | 'failed';

function RoomSkeleton({ label }: { label: string }) {
  return (
    <div className="room" aria-busy="true">
      <span className="sr-only" role="status">
        {label}
      </span>
      <div className="room-hero skeleton" aria-hidden="true" />
      <div className="room-layout" aria-hidden="true">
        <div className="room-main">
          <div className="room-panel room-skeleton-table skeleton" />
        </div>
      </div>
    </div>
  );
}

export function RoomPage() {
  const { roomId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const socket = useSocket();
  const locale = useLocale();
  const t = useT();
  const userId = useAuthStore((state) => state.session?.user.id);
  const queryKey = ['room', roomId];

  const room = useQuery({ queryKey, queryFn: () => api<RoomDto>('GET', `/rooms/${roomId}`) });

  // Live updates. Subscribing again on every `connect` is what makes reconnects work.
  useEffect(() => {
    if (!socket) return;
    const subscribe = () => {
      void socket.emitWithAck(ClientEvents.RoomJoin, { roomId }).then((ack) => {
        if (ack.ok) queryClient.setQueryData(['room', roomId], ack.data);
      });
    };
    const onUpdated = (updated: RoomDto) => {
      if (updated.id !== roomId) return;
      queryClient.setQueryData(['room', roomId], updated);
      if (!updated.members.some((member) => member.userId === userId)) navigate('/');
    };
    const onStarted = (message: GameStartedMessage) => {
      if (message.roomId === roomId) navigate(`/matches/${message.matchId}`);
    };

    socket.on('connect', subscribe);
    socket.on(ServerEvents.RoomUpdated, onUpdated);
    socket.on(ServerEvents.GameStarted, onStarted);
    if (socket.connected) subscribe();

    return () => {
      socket.off('connect', subscribe);
      socket.off(ServerEvents.RoomUpdated, onUpdated);
      socket.off(ServerEvents.GameStarted, onStarted);
      socket.emit(ClientEvents.RoomLeave, { roomId });
    };
  }, [socket, roomId, queryClient, navigate, userId]);

  const update = (data: RoomDto) => queryClient.setQueryData(queryKey, data);
  const setReady = useMutation({
    mutationFn: (body: SetReadyRequest) => api<RoomDto>('POST', `/rooms/${roomId}/ready`, body),
    onSuccess: (data) => {
      update(data);
      setAfterMatch(false);
    },
  });
  const start = useMutation({
    mutationFn: () => api<StartRoomResponse>('POST', `/rooms/${roomId}/start`),
    onSuccess: ({ matchId }) => navigate(`/matches/${matchId}`),
  });
  const leave = useMutation({
    mutationFn: () => api<RoomDto>('POST', `/rooms/${roomId}/leave`),
    onSuccess: () => navigate('/'),
  });
  const join = useMutation({
    mutationFn: () => api<RoomDto>('POST', `/rooms/${roomId}/join`),
    onSuccess: update,
  });
  const addBot = useMutation({
    mutationFn: (body: AddBotRequest) => api<RoomDto>('POST', `/rooms/${roomId}/bots`, body),
    onSuccess: update,
  });
  const removeBot = useMutation({
    mutationFn: (botUserId: string) => api<RoomDto>('DELETE', `/rooms/${roomId}/bots/${botUserId}`),
    onSuccess: update,
  });
  const kick = useMutation({
    mutationFn: (memberUserId: string) =>
      api<RoomDto>('DELETE', `/rooms/${roomId}/members/${memberUserId}`),
    onSuccess: (data) => {
      update(data);
      setKicking(null);
    },
  });
  const changeSettings = useMutation({
    mutationFn: (body: UpdateRoomSettingsRequest) =>
      api<RoomDto>('PUT', `/rooms/${roomId}/settings`, body),
    onSuccess: update,
  });
  const [botLevel, setBotLevel] = useState<BotLevel>('normal');
  /** Just back from a match and not yet asked whether they are in for another. */
  const [afterMatch, setAfterMatch] = useState(() => hasFromMatch(location.state));
  // Asked once: a reload or a step back to this page does not ask again.
  useEffect(() => {
    if (hasFromMatch(location.state)) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);
  /** Who the host is being asked about, while the question is open. */
  const [kicking, setKicking] = useState<RoomMemberDto | null>(null);
  const [choosingGame, setChoosingGame] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  useEffect(() => {
    if (copyState !== 'code' && copyState !== 'link') return;
    const timer = setTimeout(() => setCopyState('idle'), COPIED_FOR_MS);
    return () => clearTimeout(timer);
  }, [copyState]);
  const copy = async (text: string, what: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState(what);
    } catch {
      // Refused, or the page is not served securely and has no clipboard at all.
      setCopyState('failed');
    }
  };
  // The phone's own sheet: messaging apps, nearby devices. Desktop browsers mostly lack it.
  const canShare = typeof navigator.share === 'function';
  const share = async (data: ShareData) => {
    try {
      await navigator.share(data);
    } catch (error) {
      // Closing the sheet is an answer, not a failure.
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (data.url) await copy(data.url, 'link');
    }
  };
  const games = useQuery(gamesQuery);

  // The room's call can be joined from here by anyone seated in it.
  useVoiceRoom(room.data?.members.some((member) => member.userId === userId) ? roomId : null);
  useMusicRoom(room.data?.members.some((member) => member.userId === userId) ? roomId : null);

  const gameUi = room.data ? getGameUi(room.data.gameType) : undefined;
  // The table is fetched while everyone is still sitting down, so the match opens at once.
  useEffect(() => {
    gameUi?.preload?.();
  }, [gameUi]);
  const gameConfig = useGameConfig(
    room.data?.gameType ?? '',
    gameUi?.describeSettings !== undefined || gameUi?.SettingsForm !== undefined,
  );

  useDocumentTitle(room.data ? t('roomPage.title', { code: room.data.code }) : null);

  if (room.isLoading) return <RoomSkeleton label={t('roomPage.loading')} />;
  if (room.isError || !room.data) return <p className="error">{errorText(t, room.error)}</p>;

  const data = room.data;
  const me = data.members.find((member) => member.userId === userId);
  const isHost = data.hostUserId === userId;
  const settingsSummary =
    gameUi?.describeSettings && gameConfig.data
      ? gameUi.describeSettings(data.settings, gameConfig.data.config, data.members.length, locale)
      : null;
  const inviteLink = `${window.location.origin}/join/${data.code}`;
  const SettingsForm = gameUi?.SettingsForm;
  const error =
    setReady.error ??
    start.error ??
    leave.error ??
    join.error ??
    addBot.error ??
    removeBot.error ??
    changeSettings.error;
  const game = games.data?.find((definition) => definition.gameType === data.gameType);
  const gameName = game?.displayName ?? data.gameType;
  const gameArt = gameUi?.card?.icon ?? gameInitial(gameName);
  const isOpen = data.status === 'open';
  const isPrivate = data.visibility === 'private';
  const canAddBot =
    isHost && isOpen && game?.supportsBots === true && data.members.length < game.maxPlayers;
  const blocker = startBlocker(data, game);
  const primary = primaryAction(data, userId, blocker);
  const startHint =
    blocker?.kind === 'needPlayers'
      ? t('roomPage.needPlayers', { count: blocker.missing })
      : blocker?.kind === 'notReady'
        ? t('roomPage.waitingReady', { count: blocker.waiting })
        : isHost
          ? t('roomPage.canStart')
          : t('roomPage.waitingHost');
  const showSettings = SettingsForm !== undefined && gameConfig.data && isHost && isOpen;

  return (
    <div className="room page-glow" style={gameHueStyle(gameUi?.card?.hue ?? DEFAULT_HUE)}>
      <header className="room-hero">
        <span className="room-hero-ghost" aria-hidden="true">
          {gameArt}
        </span>
        <div className="room-hero-main">
          <span className="room-hero-icon" aria-hidden="true">
            {gameArt}
          </span>
          <div className="room-header-text">
            <Link className="room-back" to="/">
              <IconArrowLeft /> {t('join.backToLobby')}
            </Link>
            <div className="room-title">
              <h1>{gameName}</h1>
              <span
                className="room-visibility"
                title={isPrivate ? t('create.privateHint') : t('create.publicHint')}
              >
                {isPrivate ? <IconLock /> : <IconGlobe />}
                {isPrivate ? t('create.private') : t('create.public')}
              </span>
              {isHost && isOpen && games.data && (
                <button
                  type="button"
                  className="room-change-game"
                  onClick={() => {
                    // A start refused for the old game says nothing about the new one.
                    start.reset();
                    setChoosingGame(true);
                  }}
                >
                  {t('roomPage.changeGame')}
                </button>
              )}
            </div>
            {settingsSummary && <p className="room-hero-lead">{settingsSummary}</p>}
          </div>
        </div>

        <section className="room-ticket" aria-labelledby="room-invite-title">
          <h2 id="room-invite-title">{t('roomPage.invite')}</h2>
          <div className="room-ticket-row">
            <button
              type="button"
              className={copyState === 'code' ? 'room-code copied' : 'room-code'}
              aria-label={t('roomPage.copyCode', { code: data.code })}
              title={t('roomPage.copyCode', { code: data.code })}
              onClick={() => void copy(data.code, 'code')}
            >
              <span className="room-invite-label">{t('roomPage.code')}</span>
              <strong>{data.code}</strong>
              <span className="room-code-mark">
                {copyState === 'code' ? <IconCheck /> : <IconCopy />}
              </span>
            </button>
            <div className="room-invite-actions">
              <button
                type="button"
                className={copyState === 'link' ? 'secondary copied' : 'secondary'}
                onClick={() => void copy(inviteLink, 'link')}
              >
                {copyState === 'link' ? <IconCheck /> : <IconCopy />}
                {copyState === 'link' ? t('roomPage.copied') : t('roomPage.copy')}
              </button>
              {canShare && (
                <button
                  type="button"
                  onClick={() =>
                    void share({
                      title: t('roomPage.title', { code: data.code }),
                      text: t('roomPage.shareText', { game: gameName }),
                      url: inviteLink,
                    })
                  }
                >
                  <IconShare />
                  {t('roomPage.share')}
                </button>
              )}
            </div>
          </div>
          {/* Written out only when it could not be copied: then it has to be taken by hand. */}
          {copyState === 'failed' && (
            <div className="room-link">
              <span className="error">{t('roomPage.copyFailed')}</span>
              <code>{inviteLink}</code>
            </div>
          )}
        </section>
      </header>

      {data.status === 'in_match' && data.currentMatchId && (
        <div className="room-banner">
          <span>{t('roomPage.matchInProgress')}</span>
          <Link className="button" to={`/matches/${data.currentMatchId}`}>
            {t('continue.resume')}
            <IconArrowRight />
          </Link>
        </div>
      )}

      <div className={showSettings ? 'room-layout with-side' : 'room-layout'}>
        <div className="room-main">
          <section className="room-panel room-seats" aria-labelledby="room-seats-title">
            <div className="room-panel-head">
              <h2 id="room-seats-title">
                {t('roomPage.players')}
                <span className="chip">
                  {game
                    ? t('room.seats', { count: data.members.length, max: game.maxPlayers })
                    : data.members.length}
                </span>
              </h2>
            </div>

            <RoomTable
              room={data}
              game={game}
              icon={gameArt}
              userId={userId}
              startable={isOpen && blocker === null}
              emptySeatLabel={me ? t('roomPage.inviteToSeat') : t('roomPage.takeSeat')}
              onEmptySeat={() => (me ? void copy(inviteLink, 'link') : join.mutate())}
              onRemoveBot={(botUserId) => removeBot.mutate(botUserId)}
              removingBot={removeBot.isPending}
              onKick={(member) => {
                kick.reset();
                setKicking(member);
              }}
            />

            {canAddBot && (
              <div className="room-add-bot">
                <span className="room-add-bot-label">
                  <IconBot />
                  {t('roomPage.computerPlayer')}
                </span>
                <fieldset className="segmented">
                  <legend className="sr-only">{t('roomPage.botLevel')}</legend>
                  {BOT_LEVELS.map((level) => (
                    <label key={level}>
                      <input
                        type="radio"
                        name="bot-level"
                        checked={botLevel === level}
                        onChange={() => setBotLevel(level)}
                      />
                      <span>{t(BOT_LEVEL_KEYS[level])}</span>
                    </label>
                  ))}
                </fieldset>
                <button
                  type="button"
                  className="secondary"
                  disabled={addBot.isPending}
                  onClick={() => addBot.mutate({ level: botLevel })}
                >
                  <IconPlus />
                  {t('roomPage.addBot')}
                </button>
              </div>
            )}
          </section>

          {isOpen && (
            <div className={primary === 'start' ? 'room-actions go' : 'room-actions'}>
              <p className="room-actions-hint" role="status">
                {startHint}
              </p>
              {me && (
                <button
                  type="button"
                  className="link room-leave"
                  disabled={leave.isPending}
                  onClick={() => leave.mutate()}
                >
                  {t('continue.leave')}
                </button>
              )}
              <div className="room-actions-buttons">
                {!me && (
                  <button type="button" disabled={join.isPending} onClick={() => join.mutate()}>
                    {t('roomPage.takeSeat')}
                  </button>
                )}
                {me && (
                  <button
                    type="button"
                    className={primary === 'ready' ? 'room-ready' : 'secondary'}
                    disabled={setReady.isPending}
                    onClick={() => setReady.mutate({ ready: me.status !== 'ready' })}
                  >
                    {primary === 'ready' && <IconCheck />}
                    {me.status === 'ready' ? t('roomPage.cancelReady') : t('roomPage.imReady')}
                  </button>
                )}
                {isHost && (
                  <button
                    type="button"
                    className={primary === 'start' ? 'room-start' : 'secondary'}
                    disabled={blocker !== null || start.isPending}
                    onClick={() => start.mutate()}
                  >
                    {t('roomPage.start')}
                    {primary === 'start' && <IconArrowRight />}
                  </button>
                )}
              </div>
              {error && (
                <p className="error" role="alert">
                  {errorText(t, error)}
                </p>
              )}
            </div>
          )}
          {!isOpen && error && (
            <p className="error" role="alert">
              {errorText(t, error)}
            </p>
          )}
        </div>

        {showSettings && (
          <div className="room-side">
            <section className="room-panel" aria-labelledby="room-settings-title">
              <h2 id="room-settings-title">{t('roomPage.settings')}</h2>
              <SettingsForm
                config={gameConfig.data.config}
                value={data.settings}
                playerCount={data.members.length}
                onChange={(settings) => {
                  // A start refused over the settings is answered by changing them.
                  start.reset();
                  changeSettings.mutate({ settings });
                }}
              />
              <span className="muted hint">{t('roomPage.settingsHint')}</span>
            </section>
          </div>
        )}
      </div>

      {/* Said aloud as well as shown: a copy leaves nothing else on the page to notice. */}
      <div className="room-toast-area" aria-live="polite">
        {(copyState === 'code' || copyState === 'link') && (
          <span className="room-toast">
            <IconCheck />
            {copyState === 'code' ? t('roomPage.codeCopied') : t('roomPage.linkCopied')}
          </span>
        )}
      </div>

      {choosingGame && games.data && (
        <ChangeGameDialog
          room={data}
          games={games.data}
          onChanged={update}
          onClose={() => setChoosingGame(false)}
        />
      )}

      {afterMatch && askRematch(data, userId) && (
        <ConfirmDialog
          title={t('roomPage.rematchTitle')}
          confirmLabel={t('roomPage.imReady')}
          pendingLabel={t('roomPage.readying')}
          cancelLabel={t('roomPage.rematchLater')}
          pending={setReady.isPending}
          error={setReady.error}
          onConfirm={() => setReady.mutate({ ready: true })}
          onClose={() => setAfterMatch(false)}
        >
          <p>{t('roomPage.rematchBody')}</p>
        </ConfirmDialog>
      )}

      {kicking && (
        <ConfirmDialog
          title={t('roomPage.kickTitle', { name: kicking.displayName })}
          confirmLabel={t('roomPage.kickConfirm')}
          pendingLabel={t('roomPage.kicking')}
          pending={kick.isPending}
          error={kick.error}
          danger
          onConfirm={() => kick.mutate(kicking.userId)}
          onClose={() => setKicking(null)}
        >
          <p>{t('roomPage.kickBody')}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}
