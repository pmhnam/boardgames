import type { GameDefinitionDto, RoomDto } from '@bgp/shared-types';

/*
 * What the room page offers. The server decides for itself on every request; these only say
 * ahead of time why a match cannot start yet, and which button is the thing to do next.
 */

/** Why the match cannot start yet, in the order the server checks. */
export type StartBlocker =
  { kind: 'needPlayers'; missing: number } | { kind: 'notReady'; waiting: number };

export function startBlocker(
  room: Pick<RoomDto, 'members'>,
  game: Pick<GameDefinitionDto, 'minPlayers'> | undefined,
): StartBlocker | null {
  // A game we know nothing about: let the server say whether there are enough players.
  const missing = (game?.minPlayers ?? 0) - room.members.length;
  if (missing > 0) return { kind: 'needPlayers', missing };
  const waiting = room.members.filter((member) => member.status !== 'ready').length;
  return waiting > 0 ? { kind: 'notReady', waiting } : null;
}

export type RoomAction = 'sit' | 'ready' | 'start';

/** The one thing the viewer is expected to do next, or null while it is up to someone else. */
export function primaryAction(
  room: Pick<RoomDto, 'members' | 'hostUserId' | 'status'>,
  userId: string | undefined,
  blocker: StartBlocker | null,
): RoomAction | null {
  if (room.status !== 'open') return null;
  const me = room.members.find((member) => member.userId === userId);
  if (!me) return 'sit';
  if (me.status !== 'ready') return 'ready';
  return room.hostUserId === userId && blocker === null ? 'start' : null;
}

/** What the match page passes along to the room page when someone goes back after a match. */
export interface RoomLocationState {
  fromMatch: string;
}

export function hasFromMatch(state: unknown): state is RoomLocationState {
  return typeof state === 'object' && state !== null && 'fromMatch' in state;
}

/**
 * Whether to ask the viewer, just back from a match, if they are in for another one. Only a
 * seated person who has not said so yet is asked, and only while the room can start a match.
 */
export function askRematch(
  room: Pick<RoomDto, 'members' | 'status'>,
  userId: string | undefined,
): boolean {
  if (room.status !== 'open') return false;
  const me = room.members.find((member) => member.userId === userId);
  return me !== undefined && me.botLevel === null && me.status !== 'ready';
}

/** The seats nobody has taken, as the room page draws them. */
export interface EmptySeats {
  /** Seats that have to be filled before the match can start. */
  required: number;
  /** Seats that may stay empty: as many of them as are worth drawing. */
  optional: number;
  /** The rest of those, said as a number instead. */
  more: number;
}

export function emptySeats(
  room: Pick<RoomDto, 'members'>,
  game: Pick<GameDefinitionDto, 'minPlayers' | 'maxPlayers'> | undefined,
  mostOptional = 3,
): EmptySeats {
  // A game we know nothing about: draw the people who are here and nothing else.
  if (!game) return { required: 0, optional: 0, more: 0 };
  const seated = room.members.length;
  const required = Math.max(0, game.minPlayers - seated);
  const spare = Math.max(0, game.maxPlayers - seated) - required;
  const optional = Math.min(Math.max(0, spare), mostOptional);
  return { required, optional, more: Math.max(0, spare) - optional };
}

/** Why the room cannot switch to a game, in the order the server checks; null if it can. */
export type GameSwitchBlocker =
  { kind: 'tooManyPlayers'; maxPlayers: number; players: number } | { kind: 'noBots' };

export function gameSwitchBlocker(
  room: Pick<RoomDto, 'members'>,
  game: Pick<GameDefinitionDto, 'maxPlayers' | 'supportsBots'>,
): GameSwitchBlocker | null {
  // Nobody is put out of the room to make it fit: the host has to do that first.
  const players = room.members.length;
  if (players > game.maxPlayers) {
    return { kind: 'tooManyPlayers', maxPlayers: game.maxPlayers, players };
  }
  if (!game.supportsBots && room.members.some((member) => member.botLevel !== null)) {
    return { kind: 'noBots' };
  }
  return null;
}
