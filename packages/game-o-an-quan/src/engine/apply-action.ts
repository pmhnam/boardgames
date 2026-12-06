import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { OAnQuanAction } from '../domain/actions.js';
import type { OAnQuanState, OAnQuanStep } from '../domain/state.js';
import { advance } from '../rules/move.rules.js';
import { toPosition } from '../rules/turn.rules.js';
import { leadingSeats, scoresOf } from '../scoring/score.js';
import { validateAction } from './validate-action.js';

export function applyAction(
  state: OAnQuanState,
  action: OAnQuanAction,
  context: GameActionContext,
): OAnQuanState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);

  const playerId = context.actorPlayerId;
  const steps: OAnQuanStep[] = [];
  const result = advance(toPosition(state), action.pit, action.direction, steps);
  const { position } = result;
  const scatterPlayerId = result.scatter ? state.playerIds[result.scatter.seat] : undefined;

  const played: OAnQuanState = {
    ...state,
    pits: position.pits,
    quan: position.quan,
    capturedDan: position.capturedDan,
    capturedQuan: position.capturedQuan,
    borrowed: position.borrowed,
    lastMove: {
      playerId,
      pit: action.pit,
      direction: action.direction,
      before: { pits: [...state.pits], quan: [...state.quan] },
      steps,
      capturedDan: result.capturedDan,
      capturedQuan: result.capturedQuan,
      scatter:
        result.scatter && scatterPlayerId !== undefined
          ? {
              playerId: scatterPlayerId,
              paid: result.scatter.paid,
              borrowed: result.scatter.borrowed,
            }
          : null,
    },
  };

  if (position.endReason !== null) {
    const leaders = leadingSeats(scoresOf(position.quanValue, position));
    return {
      ...played,
      phase: 'FINISHED',
      endReason: position.endReason,
      winnerPlayerIds:
        leaders.length === 1 ? state.playerIds.filter((_, seat) => seat === leaders[0]) : [],
    };
  }

  const activePlayerId = state.playerIds[position.activeSeat];
  if (activePlayerId === undefined) throw new Error('No player in the next seat');
  return { ...played, turn: { number: position.turnNumber, activePlayerId } };
}
