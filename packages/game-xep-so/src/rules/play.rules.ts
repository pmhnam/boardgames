import type { GameValidationResult } from '@bgp/game-core';
import { XepSoRuleCodes, type XepSoRuleCode } from '../domain/errors.js';
import type { XepSoState } from '../domain/state.js';
import { tileOf } from '../domain/tiles.js';
import { readSet } from './set.rules.js';
import { hasOpened, rackOf } from './turn.rules.js';

function refuse(code: XepSoRuleCode, message: string): GameValidationResult {
  return { valid: false, code, message };
}

/** One key per set of tiles, whatever order they lie in. */
function setKey(set: readonly string[]): string {
  return [...set].sort().join(' ');
}

/** The tiles of `table` that come from the player's rack, in the order they lie. */
export function tilesPlayed(
  state: Readonly<XepSoState>,
  playerId: string,
  table: readonly (readonly string[])[],
): string[] {
  const rack = new Set(rackOf(state, playerId));
  return table.flat().filter((id) => rack.has(id));
}

/** The sets of `table` that were not on the table before. */
function newSets(
  state: Readonly<XepSoState>,
  table: readonly (readonly string[])[],
): (readonly string[])[] {
  const before = new Set(state.table.map(setKey));
  return table.filter((set) => !before.has(setKey(set)));
}

/** Whether `playerId` may leave the table as `table`. */
export function validatePlay(
  state: Readonly<XepSoState>,
  playerId: string,
  table: readonly (readonly string[])[],
): GameValidationResult {
  const laid = table.flat();
  const laidIds = new Set(laid);
  const known = new Set([...state.table.flat(), ...rackOf(state, playerId)]);
  if (laid.some((id) => !known.has(id))) {
    return refuse(XepSoRuleCodes.UnknownTile, 'That tile is not yours to play.');
  }
  if (laidIds.size !== laid.length) {
    return refuse(XepSoRuleCodes.DuplicateTile, 'A tile can only be in one place.');
  }
  if (state.table.flat().some((id) => !laidIds.has(id))) {
    return refuse(XepSoRuleCodes.TableTileMissing, 'Tiles on the table must stay there.');
  }
  if (tilesPlayed(state, playerId, table).length === 0) {
    return refuse(XepSoRuleCodes.NothingPlayed, 'Play at least one tile from your rack.');
  }
  if (table.some((set) => readSet(set.map(tileOf), state.rules.maxValue) === null)) {
    return refuse(XepSoRuleCodes.InvalidSet, 'Every set must be a run or a group.');
  }
  return hasOpened(state, playerId) ? { valid: true } : validateOpening(state, table);
}

/** A first play stands on its own: new sets only, from the rack alone, worth enough. */
function validateOpening(
  state: Readonly<XepSoState>,
  table: readonly (readonly string[])[],
): GameValidationResult {
  const added = newSets(state, table);
  const onTable = new Set(state.table.flat());
  if (added.some((set) => set.some((id) => onTable.has(id)))) {
    return refuse(
      XepSoRuleCodes.OpeningTouchesTable,
      'Open with your own tiles before using the ones on the table.',
    );
  }
  const points = added.reduce(
    (sum, set) => sum + (readSet(set.map(tileOf), state.rules.maxValue)?.points ?? 0),
    0,
  );
  if (points < state.rules.openingPoints) {
    return refuse(
      XepSoRuleCodes.OpeningTooLow,
      `Your first play must be worth at least ${state.rules.openingPoints} points; this is ${points}.`,
    );
  }
  return { valid: true };
}
