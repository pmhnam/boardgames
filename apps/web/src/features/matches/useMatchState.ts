import {
  ClientEvents,
  ErrorCodes,
  ServerEvents,
  type Ack,
  type ApiError,
  type GameFinishedMessage,
  type GameStateMessage,
  type GameAutoplayMessage,
  type PlayerAutoplayDto,
} from '@bgp/shared-types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getGameUi } from '../../games/registry';
import { useSocket } from '../../shared/websocket/SocketProvider';
import { useGameAction } from '../../shared/websocket/useGameAction';
import { acceptMatchMessage, applyFinished, mergeAutoplay } from './autoplay';

export interface MatchState {
  message: GameStateMessage | null;
  /** Why the match could not be loaded at all. */
  loadError: ApiError | null;
  /** Why the last action was refused. Cleared by the next accepted one. */
  actionError: ApiError | null;
  pending: boolean;
  sendAction(action: unknown): void;
  acceptControl(message: GameAutoplayMessage): void;
}

/**
 * How often an action is sent again before the player is told it did not go through. A player
 * racing N others loses at most N times, and the largest table seats sixteen.
 */
const MAX_RESENDS = 15;
/** Those who lost the same race spread out over this long before trying again. */
const RESEND_SPREAD_MS = 100;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The client's copy of a match: whatever the server last said. It is fetched on every
 * (re)connect and replaced by each `game.state` push; nothing is ever computed locally.
 */
export function useMatchState(gameId: string): MatchState {
  const socket = useSocket();
  const send = useGameAction<unknown>();
  const [message, setMessage] = useState<GameStateMessage | null>(null);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [actionError, setActionError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const control = useRef<{ gameId: string; players: PlayerAutoplayDto[] }>({ gameId, players: [] });
  const activeGameId = useRef(gameId);
  activeGameId.current = gameId;
  /** The newest state the server has pushed, for code that runs between renders. */
  const latest = useRef<Pick<GameStateMessage, 'gameId' | 'version' | 'status'> | null>(null);

  const mergeControl = useCallback(
    (incoming: GameAutoplayMessage) => {
      if (incoming.gameId !== gameId || incoming.gameId !== activeGameId.current) return;
      const current = control.current.gameId === gameId ? control.current.players : [];
      control.current = { gameId, players: mergeAutoplay(current, incoming.players) };
    },
    [gameId],
  );

  const acceptControl = useCallback(
    (incoming: GameAutoplayMessage) => {
      if (incoming.gameId !== activeGameId.current) return;
      mergeControl(incoming);
      setMessage((current) =>
        current?.gameId === incoming.gameId && incoming.gameId === gameId
          ? { ...current, autoplay: control.current.players }
          : current,
      );
    },
    [gameId, mergeControl],
  );

  const accept = useCallback(
    (incoming: GameStateMessage) => {
      if (incoming.gameId !== gameId || incoming.gameId !== activeGameId.current) return;
      mergeControl({ gameId, players: incoming.autoplay ?? [] });
      if (latest.current?.gameId !== gameId || incoming.version >= latest.current.version) {
        latest.current = incoming;
      }
      setMessage((current) => acceptMatchMessage(current, incoming, control.current.players));
    },
    [gameId, mergeControl],
  );

  const sync = useCallback(async (): Promise<GameStateMessage | null> => {
    if (!socket) return null;
    const ack: Ack<GameStateMessage> = await socket.emitWithAck(ClientEvents.GameSync, { gameId });
    if (ack.ok) {
      setLoadError(null);
      accept(ack.data);
      return ack.data;
    }
    setLoadError(ack.error);
    return null;
  }, [socket, gameId, accept]);

  useEffect(() => {
    if (!socket) return;
    const onConnect = () => void sync();
    const onState = (incoming: GameStateMessage) => {
      if (incoming.gameId === gameId) accept(incoming);
    };
    // Usually a state push has already said the match is over. Not when an administrator ends
    // it: then this is the only word of it.
    const onFinished = (finished: GameFinishedMessage) => {
      if (finished.gameId === gameId) setMessage((current) => applyFinished(current, finished));
    };
    socket.on('connect', onConnect);
    socket.on(ServerEvents.GameState, onState);
    socket.on(ServerEvents.GameFinished, onFinished);
    socket.on(ServerEvents.GameAutoplay, acceptControl);
    if (socket.connected) void sync();
    return () => {
      socket.off('connect', onConnect);
      socket.off(ServerEvents.GameState, onState);
      socket.off(ServerEvents.GameFinished, onFinished);
      socket.off(ServerEvents.GameAutoplay, acceptControl);
    };
  }, [socket, gameId, sync, accept, acceptControl]);

  const sendAction = useCallback(
    (action: unknown) => {
      // Nothing can be sent while offline; the page says so, and the board waits.
      if (!message || pending || !socket?.connected) return;
      if (
        message.autoplay?.some(
          (player) => player.playerId === message.viewerPlayerId && player.level !== null,
        )
      )
        return;
      setPending(true);
      const ui = getGameUi(message.gameType);
      const resendOnConflict = ui?.resendOnConflict === true;
      // Beaten to it: the state that says so is already on its way, and that is the answer.
      const overtaken = (error: ApiError): boolean => {
        const rule = error.details?.rule;
        return (
          error.code === ErrorCodes.InvalidAction &&
          typeof rule === 'string' &&
          ui?.overtakenRules?.includes(rule) === true
        );
      };
      const attempt = async (expectedVersion: number, resendsLeft: number): Promise<void> => {
        const ack = await send({ gameId, expectedVersion, action });
        if (ack.ok || ack.error.code !== ErrorCodes.GameVersionConflict) {
          setActionError(ack.ok || overtaken(ack.error) ? null : ack.error);
          return;
        }
        const resend = resendOnConflict && resendsLeft > 0;
        // Everyone who lost this race is about to do the same: waiting a moment each lets most
        // of them come back after the others have moved on.
        if (resend) await pause(Math.random() * RESEND_SPREAD_MS);
        // The refusal says which version the match had reached, and the moves that won the race
        // have been pushed here since: resending needs no fresh copy of the whole table.
        const refusedAt = ack.error.details?.latestVersion;
        if (resend && typeof refusedAt === 'number') {
          const seen = latest.current?.gameId === gameId ? latest.current : null;
          if (seen && seen.status !== 'playing') return setActionError(ack.error);
          return attempt(Math.max(refusedAt, seen?.version ?? 0), resendsLeft - 1);
        }
        // Our copy was stale: fetch the authoritative state instead of guessing.
        const fresh = await sync();
        if (resend && fresh?.status === 'playing') return attempt(fresh.version, resendsLeft - 1);
        setActionError(ack.error);
      };
      void attempt(message.version, MAX_RESENDS)
        // The connection dropped before the answer came. Whether the move was made is told by
        // the sync on reconnecting.
        .catch(() => undefined)
        .finally(() => setPending(false));
    },
    [message, pending, socket, send, gameId, sync],
  );

  return {
    message: message?.gameId === gameId ? message : null,
    loadError,
    actionError,
    pending,
    sendAction,
    acceptControl,
  };
}
