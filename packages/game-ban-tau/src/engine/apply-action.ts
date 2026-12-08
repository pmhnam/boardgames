import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { BanTauAction, FireAction, PlaceFleetAction } from '../domain/actions.js';
import type { BanTauState } from '../domain/state.js';
import { resultOfLastShot, sunkShips } from '../rules/fire.rules.js';
import { otherSeat, seatOf } from '../rules/turn.rules.js';
import { validateAction } from './validate-action.js';

function place(state: BanTauState, seat: number, action: PlaceFleetAction): BanTauState {
  const fleets = state.fleets.map((fleet, index) =>
    index === seat ? action.ships.map((ship) => ({ ...ship })) : fleet,
  );
  const allPlaced = fleets.every((fleet) => fleet !== null);
  return {
    ...state,
    fleets,
    phase: allPlaced ? 'FIRING' : 'PLACING',
  };
}

function fire(state: BanTauState, seat: number, action: FireAction): BanTauState {
  const target = state.fleets[otherSeat(seat)];
  if (!target) throw new Error('Firing at a fleet that was never placed');
  const fired = [...(state.shots[seat] ?? []), { row: action.row, col: action.col }];
  const shots = state.shots.map((list, index) => (index === seat ? fired : list));
  const { result, ship } = resultOfLastShot(target, state.fleet, fired);
  const playerId = state.playerIds[seat] as string;

  const shot: BanTauState = {
    ...state,
    shots,
    lastShot: {
      playerId,
      row: action.row,
      col: action.col,
      result,
      shipLength: ship === -1 ? null : (state.fleet[ship] as number),
    },
  };

  if (sunkShips(target, state.fleet, fired).every(Boolean)) {
    return { ...shot, phase: 'FINISHED', winnerPlayerIds: [playerId] };
  }
  if (result !== 'MISS' && state.hitShootsAgain) return shot;
  const next = state.playerIds[otherSeat(seat)];
  if (next === undefined) throw new Error('No player in the next seat');
  return { ...shot, turn: { number: state.turn.number + 1, activePlayerId: next } };
}

export function applyAction(
  state: BanTauState,
  action: BanTauAction,
  context: GameActionContext,
): BanTauState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);
  const seat = seatOf(state, context.actorPlayerId);
  return action.type === 'PLACE_FLEET' ? place(state, seat, action) : fire(state, seat, action);
}
