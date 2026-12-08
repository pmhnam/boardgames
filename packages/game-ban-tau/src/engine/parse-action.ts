import type { ParseActionResult } from '@bgp/game-core';
import type { BanTauAction, ShipPlacement } from '../domain/actions.js';

const MAX_SHIPS = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePlacement(raw: unknown): ShipPlacement | null {
  if (!isRecord(raw)) return null;
  const { row, col, orientation } = raw;
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  if (orientation !== 'H' && orientation !== 'V') return null;
  return { row: row as number, col: col as number, orientation };
}

/** Shape check for untrusted input. Only known fields are copied. */
export function parseAction(raw: unknown): ParseActionResult<BanTauAction> {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return { ok: false, message: 'Action must be an object with a type.' };
  }
  switch (raw.type) {
    case 'PLACE_FLEET': {
      if (!Array.isArray(raw.ships) || raw.ships.length > MAX_SHIPS) {
        return { ok: false, message: 'PLACE_FLEET needs a list of ships.' };
      }
      const ships: ShipPlacement[] = [];
      for (const item of raw.ships) {
        const placement = parsePlacement(item);
        if (placement === null) {
          return {
            ok: false,
            message: 'Each ship needs an integer row and col and an orientation "H" or "V".',
          };
        }
        ships.push(placement);
      }
      return { ok: true, action: { type: 'PLACE_FLEET', ships } };
    }
    case 'FIRE': {
      const { row, col } = raw;
      if (!Number.isInteger(row) || !Number.isInteger(col)) {
        return { ok: false, message: 'FIRE needs an integer row and col.' };
      }
      return { ok: true, action: { type: 'FIRE', row: row as number, col: col as number } };
    }
    default:
      return { ok: false, message: `Unknown action type: ${raw.type}` };
  }
}
