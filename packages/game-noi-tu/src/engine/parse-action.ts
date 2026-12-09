import type { ParseActionResult } from '@bgp/game-core';
import type { NoiTuAction } from '../domain/actions.js';

/** Far longer than any two syllables, short enough that nobody stores an essay. */
export const MAX_WORD_LENGTH = 40;

export function parseAction(raw: unknown): ParseActionResult<NoiTuAction> {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, message: 'Action must be an object.' };
  }
  const action = raw as Record<string, unknown>;
  switch (action.type) {
    case 'SAY':
      if (typeof action.word !== 'string' || action.word.length > MAX_WORD_LENGTH) {
        return { ok: false, message: `SAY needs a word of at most ${MAX_WORD_LENGTH} characters.` };
      }
      return { ok: true, action: { type: 'SAY', word: action.word } };
    case 'VOTE':
      if (typeof action.accept !== 'boolean') {
        return { ok: false, message: 'VOTE needs accept: true or false.' };
      }
      return { ok: true, action: { type: 'VOTE', accept: action.accept } };
    case 'GIVE_UP':
      return { ok: true, action: { type: 'GIVE_UP' } };
    case 'TIMEOUT':
      return { ok: true, action: { type: 'TIMEOUT' } };
    default:
      return { ok: false, message: 'Unknown action type.' };
  }
}
