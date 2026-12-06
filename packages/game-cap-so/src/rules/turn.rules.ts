import type { GameValidationResult } from '@bgp/game-core';
import { CapSoRuleCodes } from '../domain/errors.js';
import type { CapSoState } from '../domain/state.js';

export function validateCanAct(state: CapSoState, playerId: string): GameValidationResult {
  if (state.phase !== 'PLAYING') {
    return { valid: false, code: CapSoRuleCodes.GameNotPlaying, message: 'The match is over.' };
  }
  if (state.activePlayerId !== playerId) {
    return { valid: false, code: CapSoRuleCodes.NotYourTurn, message: 'It is not your turn.' };
  }
  return { valid: true };
}

/** Whoever sits after `playerId`. */
export function nextPlayerId(playerIds: readonly string[], playerId: string): string {
  const index = playerIds.indexOf(playerId);
  return playerIds[(index + 1) % playerIds.length] as string;
}
