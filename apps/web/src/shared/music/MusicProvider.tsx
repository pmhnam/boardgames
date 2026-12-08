import {
  ClientEvents,
  ServerEvents,
  type Ack,
  type ApiError,
  type MusicClosedMessage,
  type MusicCommand,
  type MusicState,
} from '@bgp/shared-types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useSocket } from '../websocket/SocketProvider';
import type { HeardState } from './music-sync';

const VOLUME_KEY = 'bgp-music-volume';
const DEFAULT_VOLUME = 60;

interface MusicActions {
  /** Plays the room's music in this browser, from wherever the room is up to. */
  listen(): void;
  /** Stops playing it here. The room's music goes on for everyone else. */
  stopListening(): void;
  /** Sends a change for the whole room. Resolves to why it was refused, or null. */
  control(command: MusicCommand): Promise<ApiError | null>;
  setVolume(volume: number): void;
  /** Opens or closes the music bar on a page that offers a room. */
  setOpen(open: boolean): void;
  /** Says which room's music the page in view belongs to, or that it has none. */
  offer(roomId: string | null): void;
}

interface MusicView {
  /** The room whose music is shown: the one being listened to, else the page's. */
  roomId: string | null;
  heard: HeardState | null;
  listening: boolean;
  /** The viewer opened the bar, or something is playing in the room. */
  open: boolean;
  volume: number;
}

const ActionsContext = createContext<MusicActions | null>(null);
const ViewContext = createContext<MusicView>({
  roomId: null,
  heard: null,
  listening: false,
  open: false,
  volume: DEFAULT_VOLUME,
});

function loadVolume(): number {
  const stored = localStorage.getItem(VOLUME_KEY);
  const volume = Number(stored);
  return stored !== null && Number.isFinite(volume) && volume >= 0 && volume <= 100
    ? volume
    : DEFAULT_VOLUME;
}

/**
 * A room's music, kept above the pages like its call: it plays on while its people move between
 * the room and the match. The server says what is playing and where it is up to; each browser
 * that listens plays it from YouTube and keeps up.
 */
export function MusicProvider({ children }: { children: ReactNode }) {
  const socket = useSocket();
  const [offeredRoomId, setOfferedRoomId] = useState<string | null>(null);
  const [listeningRoomId, setListeningRoomId] = useState<string | null>(null);
  const [heard, setHeard] = useState<HeardState | null>(null);
  const [opened, setOpened] = useState(false);
  const [volume, setVolumeState] = useState(loadVolume);
  const roomId = listeningRoomId ?? offeredRoomId;

  // Told how the room's music stands on every (re)connect, and of every change after.
  useEffect(() => {
    if (!socket || roomId === null) return;
    let live = true;
    const take = (state: MusicState) => {
      if (!live || state.roomId !== roomId) return;
      setHeard((previous) =>
        previous && previous.state.roomId === roomId && previous.state.revision > state.revision
          ? previous
          : { state, receivedAtMs: Date.now() },
      );
    };
    const sync = () => {
      void socket
        .emitWithAck(ClientEvents.MusicSync, { roomId })
        .then((ack: Ack<MusicState>) => {
          if (ack.ok) take(ack.data);
        })
        .catch(() => undefined);
    };
    const onClosed = (message: MusicClosedMessage) => {
      if (!live || message.roomId !== roomId) return;
      setListeningRoomId((listening) => (listening === roomId ? null : listening));
      setHeard(null);
    };
    sync();
    socket.on('connect', sync);
    socket.on(ServerEvents.MusicState, take);
    socket.on(ServerEvents.MusicClosed, onClosed);
    return () => {
      live = false;
      socket.off('connect', sync);
      socket.off(ServerEvents.MusicState, take);
      socket.off(ServerEvents.MusicClosed, onClosed);
      setHeard(null);
      socket.emit(ClientEvents.MusicLeave, { roomId });
    };
  }, [socket, roomId]);

  // Signing out stops the music with everything else.
  useEffect(() => {
    if (!socket) setListeningRoomId(null);
  }, [socket]);

  const actions = useMemo<MusicActions>(
    () => ({
      listen() {
        setListeningRoomId((listening) => listening ?? offeredRoomId);
      },
      stopListening() {
        setListeningRoomId(null);
      },
      async control(command) {
        if (!socket || roomId === null) return null;
        try {
          const ack: Ack<MusicState> = await socket.emitWithAck(ClientEvents.MusicControl, {
            roomId,
            command,
          });
          return ack.ok ? null : ack.error;
        } catch {
          return null;
        }
      },
      setVolume(next) {
        setVolumeState(next);
        localStorage.setItem(VOLUME_KEY, String(next));
      },
      setOpen: setOpened,
      offer: setOfferedRoomId,
    }),
    [socket, roomId, offeredRoomId],
  );

  const somethingOn = heard?.state.current != null;
  const view = useMemo<MusicView>(
    () => ({
      roomId,
      heard,
      listening: listeningRoomId !== null,
      open: roomId !== null && (opened || somethingOn || listeningRoomId !== null),
      volume,
    }),
    [roomId, heard, listeningRoomId, opened, somethingOn, volume],
  );
  return (
    <ActionsContext.Provider value={actions}>
      <ViewContext.Provider value={view}>{children}</ViewContext.Provider>
    </ActionsContext.Provider>
  );
}

export function useMusicActions(): MusicActions {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error('useMusicActions needs a MusicProvider above it');
  return actions;
}

export function useMusicView(): MusicView {
  return useContext(ViewContext);
}

/** For a page that belongs to a room: its music can be seen and played from there. */
export function useMusicRoom(roomId: string | null | undefined): void {
  const offer = useContext(ActionsContext)?.offer;
  const offered = roomId ?? null;
  const set = useCallback((value: string | null) => offer?.(value), [offer]);
  useEffect(() => {
    set(offered);
    return () => set(null);
  }, [offered, set]);
}
