import type { ParseActionResult } from '@bgp/game-core';
import type { CaroAction } from '../domain/actions.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Shape check for untrusted input. Only known fields are copied. */
export function parseAction(raw: unknown): ParseActionResult<CaroAction> {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { ok: false, message: 'Action must be an object with a type.' };
  }
  if (raw.type === 'RESIGN') return { ok: true, action: { type: 'RESIGN' } };
  if (raw.type !== 'PLACE_STONE') {
    return { ok: false, message: `Unknown action type: ${raw.type}` };
  }
  const position = raw.position;
  if (!isRecord(position) || !Number.isInteger(position.row) || !Number.isInteger(position.col)) {
    return { ok: false, message: 'PLACE_STONE needs an integer position { row, col }.' };
  }
  return {
    ok: true,
    action: {
      type: 'PLACE_STONE',
      position: { row: position.row as number, col: position.col as number },
    },
  };
}
