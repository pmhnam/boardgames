import type { XepSoState } from '../domain/state.js';

export function addMs(iso: string, ms: number): string {
  return new Date(Date.parse(iso) + ms).toISOString();
}

export function isPast(now: string, at: string): boolean {
  return Date.parse(now) >= Date.parse(at);
}

export function nextPlayerId(state: Readonly<XepSoState>): string {
  const from = state.playerIds.indexOf(state.activePlayerId);
  return state.playerIds[(from + 1) % state.playerIds.length] as string;
}

export function hasOpened(state: Readonly<XepSoState>, playerId: string): boolean {
  return state.openedIds.includes(playerId);
}

export function rackOf(state: Readonly<XepSoState>, playerId: string): readonly string[] {
  return state.racks[playerId] ?? [];
}
