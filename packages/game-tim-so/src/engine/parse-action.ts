import type { ParseActionResult } from '@bgp/game-core';
import type { TimSoAction } from '../domain/actions.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Shape check for untrusted input. Only known fields are copied. */
export function parseAction(raw: unknown): ParseActionResult<TimSoAction> {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { ok: false, message: 'Action must be an object with a type.' };
  }
  switch (raw.type) {
    case 'CLAIM':
      if (!Number.isInteger(raw.number)) {
        return { ok: false, message: 'CLAIM needs an integer number.' };
      }
      return { ok: true, action: { type: 'CLAIM', number: raw.number as number } };
    default:
      return { ok: false, message: `Unknown action type: ${raw.type}` };
  }
}
