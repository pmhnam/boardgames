import type { ParseActionResult } from '@bgp/game-core';
import type { XepSoAction } from '../domain/actions.js';

/** More tiles than any config allows; a payload past it is not a table. */
export const MAX_LAID_TILES = 200;
const MAX_ID_LENGTH = 20;

function parseTable(raw: unknown): string[][] | null {
  if (!Array.isArray(raw) || raw.length > MAX_LAID_TILES) return null;
  const table: string[][] = [];
  let count = 0;
  for (const set of raw as unknown[]) {
    if (!Array.isArray(set)) return null;
    count += set.length;
    if (count > MAX_LAID_TILES) return null;
    const ids: string[] = [];
    for (const id of set as unknown[]) {
      if (typeof id !== 'string' || id.length > MAX_ID_LENGTH) return null;
      ids.push(id);
    }
    table.push(ids);
  }
  return table;
}

export function parseAction(raw: unknown): ParseActionResult<XepSoAction> {
  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, message: 'Action must be an object.' };
  }
  const action = raw as Record<string, unknown>;
  switch (action.type) {
    case 'PLAY': {
      const table = parseTable(action.table);
      return table
        ? { ok: true, action: { type: 'PLAY', table } }
        : { ok: false, message: 'PLAY needs the table as a list of lists of tile ids.' };
    }
    case 'DRAW':
      return { ok: true, action: { type: 'DRAW' } };
    case 'PASS':
      return { ok: true, action: { type: 'PASS' } };
    case 'TIMEOUT':
      return { ok: true, action: { type: 'TIMEOUT' } };
    default:
      return { ok: false, message: 'Unknown action type.' };
  }
}
