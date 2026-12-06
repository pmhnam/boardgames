import type { ParseActionResult } from '@bgp/game-core';
import type { CapSoAction } from '../domain/actions.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Shape check for untrusted input. Only known fields are copied. */
export function parseAction(raw: unknown): ParseActionResult<CapSoAction> {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { ok: false, message: 'Action must be an object with a type.' };
  }
  switch (raw.type) {
    case 'TAKE_PAIR':
      if (!Number.isInteger(raw.a) || !Number.isInteger(raw.b)) {
        return { ok: false, message: 'TAKE_PAIR needs integer cell indexes a and b.' };
      }
      return { ok: true, action: { type: 'TAKE_PAIR', a: raw.a as number, b: raw.b as number } };
    case 'ADD_NUMBERS':
      return { ok: true, action: { type: 'ADD_NUMBERS' } };
    default:
      return { ok: false, message: `Unknown action type: ${raw.type}` };
  }
}
