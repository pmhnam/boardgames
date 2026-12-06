import type { GameValidationResult } from '@bgp/game-core';
import { CapSoRuleCodes } from '../domain/errors.js';
import type { CapSoState } from '../domain/state.js';
import { valuesMatch } from './match.rules.js';
import { isConnected } from './path.rules.js';

export function validatePair(state: CapSoState, a: number, b: number): GameValidationResult {
  const count = state.cells.length;
  if (a < 0 || b < 0 || a >= count || b >= count) {
    return { valid: false, code: CapSoRuleCodes.CellOutOfRange, message: 'No such cell.' };
  }
  if (a === b) {
    return { valid: false, code: CapSoRuleCodes.SameCell, message: 'Pick two different numbers.' };
  }
  const x = state.cells[a];
  const y = state.cells[b];
  if (x === null || y === null || x === undefined || y === undefined) {
    return {
      valid: false,
      code: CapSoRuleCodes.CellEmpty,
      message: 'That cell is already cleared.',
    };
  }
  if (!valuesMatch(x, y)) {
    return {
      valid: false,
      code: CapSoRuleCodes.NotAMatch,
      message: 'The numbers must be equal or add up to ten.',
    };
  }
  if (!isConnected(state.cells, state.columns, a, b)) {
    return {
      valid: false,
      code: CapSoRuleCodes.PathBlocked,
      message: 'The numbers must be lined up with no number between them.',
    };
  }
  return { valid: true };
}

export function validateAdd(state: CapSoState): GameValidationResult {
  if (state.addsLeft <= 0) {
    return { valid: false, code: CapSoRuleCodes.NoAddsLeft, message: 'No adds are left.' };
  }
  return { valid: true };
}
