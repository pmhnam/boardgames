import type { GameValidationResult } from '@bgp/game-core';
import { TimSoRuleCodes } from '../domain/errors.js';
import type { TimSoState } from '../domain/state.js';
import { nextNumber } from './outcome.rules.js';

/** There are no turns: any player may circle the next number, and only the next number. */
export function validateClaim(
  state: TimSoState,
  playerId: string,
  number: number,
): GameValidationResult {
  const next = nextNumber(state.owners);
  if (next === null) {
    return { valid: false, code: TimSoRuleCodes.GameNotPlaying, message: 'The match is over.' };
  }
  if (!state.playerIds.includes(playerId)) {
    return {
      valid: false,
      code: TimSoRuleCodes.NotAPlayer,
      message: 'Only players may circle numbers.',
    };
  }
  if (!Number.isInteger(number) || number < 1 || number > state.owners.length) {
    return {
      valid: false,
      code: TimSoRuleCodes.NumberOutOfRange,
      message: `The numbers run from 1 to ${state.owners.length}.`,
    };
  }
  if (number < next) {
    return {
      valid: false,
      code: TimSoRuleCodes.AlreadyClaimed,
      message: `${number} is already circled.`,
    };
  }
  if (number > next) {
    return {
      valid: false,
      code: TimSoRuleCodes.NotNextNumber,
      message: `The number to find is ${next}.`,
    };
  }
  return { valid: true };
}
