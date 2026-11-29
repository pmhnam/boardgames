import type { ParseActionResult } from '@bgp/game-core';
import type { CrewTricksAction } from '../domain/actions.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const fail = (message: string) => ({ ok: false as const, message });

/**
 * Shape check for untrusted input. Only known fields are copied into the result, so anything
 * else a client sends is dropped here.
 */
export function parseAction(raw: unknown): ParseActionResult<CrewTricksAction> {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return fail('Action must be an object with a type.');
  }

  switch (raw.type) {
    case 'TAKE_TASK':
      if (typeof raw.taskId !== 'string') return fail('TAKE_TASK needs a taskId.');
      return { ok: true, action: { type: 'TAKE_TASK', taskId: raw.taskId } };

    case 'PLAY_CARD':
    case 'SIGNAL':
      if (typeof raw.cardId !== 'string') return fail(`${raw.type} needs a cardId.`);
      return { ok: true, action: { type: raw.type, cardId: raw.cardId } };

    default:
      return fail(`Unknown action type: ${raw.type}`);
  }
}
