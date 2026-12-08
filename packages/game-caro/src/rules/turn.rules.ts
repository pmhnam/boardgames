import type { GameValidationResult } from '@bgp/game-core';
import { CaroRuleCodes } from '../domain/errors.js';
import type { CaroState } from '../domain/state.js';

export function validateCanAct(state: CaroState, playerId: string): GameValidationResult {
  if (state.phase !== 'PLAYING') {
    return {
      valid: false,
      code: CaroRuleCodes.GameNotPlaying,
      message: 'The game is not in progress.',
    };
  }
  if (state.turn.activePlayerId !== playerId) {
    return { valid: false, code: CaroRuleCodes.NotYourTurn, message: 'It is not your turn.' };
  }
  return { valid: true };
}

/** A seated player may give up whenever the match is on, whoever's turn it is. */
export function validateCanResign(state: CaroState, playerId: string): GameValidationResult {
  if (state.phase !== 'PLAYING') {
    return {
      valid: false,
      code: CaroRuleCodes.GameNotPlaying,
      message: 'The game is not in progress.',
    };
  }
  if (!state.playerIds.includes(playerId)) {
    return {
      valid: false,
      code: CaroRuleCodes.NotYourTurn,
      message: 'You are not playing this match.',
    };
  }
  return { valid: true };
}

export function getOpponentId(state: Pick<CaroState, 'playerIds'>, playerId: string): string {
  const opponent = state.playerIds.find((candidate) => candidate !== playerId);
  if (opponent === undefined) throw new Error(`No opponent for player ${playerId}`);
  return opponent;
}
