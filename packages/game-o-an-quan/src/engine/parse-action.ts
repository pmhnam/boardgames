import type { ParseActionResult } from '@bgp/game-core';
import type { OAnQuanAction } from '../domain/actions.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Shape check for untrusted input. Only known fields are copied. */
export function parseAction(raw: unknown): ParseActionResult<OAnQuanAction> {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { ok: false, message: 'Action must be an object with a type.' };
  }
  if (raw.type !== 'SOW') {
    return { ok: false, message: `Unknown action type: ${raw.type}` };
  }
  const { pit, direction } = raw;
  if (!Number.isInteger(pit)) {
    return { ok: false, message: 'SOW needs an integer pit.' };
  }
  if (direction !== 'cw' && direction !== 'ccw') {
    return { ok: false, message: 'SOW needs a direction: "cw" or "ccw".' };
  }
  return { ok: true, action: { type: 'SOW', pit: pit as number, direction } };
}
