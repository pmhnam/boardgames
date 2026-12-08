import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { BanTauAction, FireAction, PlaceFleetAction } from '../domain/actions.js';
import { BanTauRuleCodes } from '../domain/errors.js';
import type { BanTauState } from '../domain/state.js';
import { hasFiredAt } from '../rules/fire.rules.js';
import { checkFleet, isOnBoard } from '../rules/fleet.rules.js';
import { seatOf } from '../rules/turn.rules.js';

const VALID: GameValidationResult = { valid: true };

function refuse(code: string, message: string): GameValidationResult {
  return { valid: false, code, message };
}

const FLEET_PROBLEMS = {
  COUNT: 'The fleet must list every ship once.',
  OFF_BOARD: 'A ship runs off the board.',
  OVERLAP: 'Two ships share a square.',
} as const;

function validatePlace(state: BanTauState, seat: number, action: PlaceFleetAction) {
  if (state.phase !== 'PLACING') {
    return refuse(BanTauRuleCodes.WrongPhase, 'The fleets are already at sea.');
  }
  if (state.fleets[seat] !== null) {
    return refuse(BanTauRuleCodes.AlreadyPlaced, 'Your fleet is already placed.');
  }
  const check = checkFleet(action.ships, state.fleet, state.boardSize);
  if (!check.ok) return refuse(BanTauRuleCodes.InvalidFleet, FLEET_PROBLEMS[check.problem]);
  return VALID;
}

function validateFire(state: BanTauState, seat: number, actorPlayerId: string, action: FireAction) {
  if (state.phase !== 'FIRING') {
    return refuse(BanTauRuleCodes.WrongPhase, 'Both fleets must be placed before anyone fires.');
  }
  if (state.turn.activePlayerId !== actorPlayerId) {
    return refuse(BanTauRuleCodes.NotYourTurn, 'It is not your turn.');
  }
  if (!isOnBoard(action, state.boardSize)) {
    return refuse(BanTauRuleCodes.InvalidCell, 'That square is off the board.');
  }
  if (hasFiredAt(state.shots[seat] ?? [], action)) {
    return refuse(BanTauRuleCodes.AlreadyFired, 'You have already fired at that square.');
  }
  return VALID;
}

export function validateAction(
  state: BanTauState,
  action: BanTauAction,
  context: GameActionContext,
): GameValidationResult {
  if (state.phase === 'FINISHED') {
    return refuse(BanTauRuleCodes.GameNotPlaying, 'The game is over.');
  }
  const seat = seatOf(state, context.actorPlayerId);
  if (seat === -1) return refuse(BanTauRuleCodes.NotYourTurn, 'You are not playing this match.');
  return action.type === 'PLACE_FLEET'
    ? validatePlace(state, seat, action)
    : validateFire(state, seat, context.actorPlayerId, action);
}
