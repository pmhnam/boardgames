import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { XepSoAction } from '../domain/actions.js';
import type { XepSoState } from '../domain/state.js';
import { tileOf } from '../domain/tiles.js';
import { tilesPlayed } from '../rules/play.rules.js';
import { readSet } from '../rules/set.rules.js';
import { addMs, hasOpened, nextPlayerId, rackOf } from '../rules/turn.rules.js';
import { validateAction } from './validate-action.js';

export function applyAction(
  state: Readonly<XepSoState>,
  action: Readonly<XepSoAction>,
  context: GameActionContext,
): XepSoState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);
  const moved = move(state, action);
  if (moved.ending !== null) return { ...moved, turnDeadline: null };
  return {
    ...moved,
    activePlayerId: nextPlayerId(state),
    turnNumber: state.turnNumber + 1,
    turnDeadline: state.rules.turnMs === null ? null : addMs(context.now, state.rules.turnMs),
  };
}

function move(state: Readonly<XepSoState>, action: Readonly<XepSoAction>): XepSoState {
  switch (action.type) {
    case 'PLAY':
      return play(state, action.table);
    case 'DRAW':
      return draw(state, false);
    case 'PASS':
      return pass(state, false);
    case 'TIMEOUT':
      return state.pool.length > 0 ? draw(state, true) : pass(state, true);
  }
}

function play(state: Readonly<XepSoState>, table: readonly (readonly string[])[]): XepSoState {
  const playerId = state.activePlayerId;
  const tileIds = tilesPlayed(state, playerId, table);
  const rack = rackOf(state, playerId).filter((id) => !tileIds.includes(id));
  return {
    ...state,
    // Kept in reading order, so that every client shows a set the same way.
    table: table.map(
      (set) => readSet(set.map(tileOf), state.rules.maxValue)?.tiles.map((tile) => tile.id) ?? [],
    ),
    racks: { ...state.racks, [playerId]: rack },
    openedIds: hasOpened(state, playerId) ? state.openedIds : [...state.openedIds, playerId],
    passes: 0,
    lastMove: { type: 'PLAY', playerId, tileIds },
    ending: rack.length === 0 ? 'RACK_EMPTY' : null,
  };
}

function draw(state: Readonly<XepSoState>, timedOut: boolean): XepSoState {
  const playerId = state.activePlayerId;
  const tileId = state.pool[state.pool.length - 1] as string;
  return {
    ...state,
    pool: state.pool.slice(0, -1),
    racks: { ...state.racks, [playerId]: [...rackOf(state, playerId), tileId] },
    passes: 0,
    lastMove: { type: 'DRAW', playerId, tileId, timedOut },
  };
}

/** With the pool empty and nobody playing for a whole round, the game is stuck, and over. */
function pass(state: Readonly<XepSoState>, timedOut: boolean): XepSoState {
  const passes = state.passes + 1;
  return {
    ...state,
    passes,
    lastMove: { type: 'PASS', playerId: state.activePlayerId, timedOut },
    ending: passes >= state.playerIds.length ? 'STUCK' : null,
  };
}
