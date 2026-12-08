import type { GameViewer } from '@bgp/game-core';
import type { Orientation } from '../domain/actions.js';
import type { BanTauPhase, BanTauState, LastShot } from '../domain/state.js';
import { shipAt, sunkShips } from '../rules/fire.rules.js';
import { otherSeat, seatOf } from '../rules/turn.rules.js';
import { scoresOf } from '../scoring/score.js';

export interface ShipView {
  /** Index in the fleet. */
  ship: number;
  length: number;
  row: number;
  col: number;
  orientation: Orientation;
  sunk: boolean;
}

export interface ShotView {
  row: number;
  col: number;
  hit: boolean;
}

/** One seat's waters, as the viewer may see them. */
export interface WatersView {
  /** The shots fired into these waters, in order. */
  shots: ShotView[];
  /** The ships the viewer may see here: all their own, otherwise only the sunk ones. */
  ships: ShipView[];
  /** Which ships of this fleet are sunk, by ship. */
  sunk: boolean[];
}

export interface BanTauView {
  id: string;
  phase: BanTauPhase;
  boardSize: number;
  fleet: number[];
  hitShootsAgain: boolean;
  /** Seat order. */
  playerIds: string[];
  startingPlayerId: string;
  /** Whether each seat has placed its fleet, by seat. */
  ready: boolean[];
  /** Each seat's waters, by seat. */
  waters: WatersView[];
  /** Squares of enemy ships each seat has hit, by seat. */
  scores: number[];
  turn: { number: number; activePlayerId: string };
  lastShot: LastShot | null;
  winnerPlayerIds: string[];
  /** What the viewer may do right now. */
  legal: { canPlace: boolean; canFire: boolean };
}

function watersOf(state: BanTauState, seat: number, viewerSeat: number): WatersView {
  const fleet = state.fleets[seat];
  const incoming = state.shots[otherSeat(seat)] ?? [];
  if (!fleet) return { shots: [], ships: [], sunk: state.fleet.map(() => false) };
  const sunk = sunkShips(fleet, state.fleet, incoming);
  const showAll = seat === viewerSeat || state.phase === 'FINISHED';
  return {
    shots: incoming.map((shot) => ({
      row: shot.row,
      col: shot.col,
      hit: shipAt(fleet, state.fleet, shot) !== -1,
    })),
    ships: fleet.flatMap((placement, ship) =>
      showAll || sunk[ship]
        ? [
            {
              ship,
              length: state.fleet[ship] as number,
              row: placement.row,
              col: placement.col,
              orientation: placement.orientation,
              sunk: sunk[ship] as boolean,
            },
          ]
        : [],
    ),
    sunk,
  };
}

/** Each player sees their own fleet; of the other, only the shots and the ships already sunk. */
export function getPublicView(state: BanTauState, viewer: GameViewer): BanTauView {
  const viewerSeat = viewer.type === 'player' ? seatOf(state, viewer.playerId) : -1;
  const isPlayer = viewerSeat !== -1;
  return {
    id: state.id,
    phase: state.phase,
    boardSize: state.boardSize,
    fleet: [...state.fleet],
    hitShootsAgain: state.hitShootsAgain,
    playerIds: [...state.playerIds],
    startingPlayerId: state.startingPlayerId,
    ready: state.fleets.map((fleet) => fleet !== null),
    waters: state.playerIds.map((_, seat) => watersOf(state, seat, viewerSeat)),
    scores: scoresOf(state),
    turn: { number: state.turn.number, activePlayerId: state.turn.activePlayerId },
    lastShot: state.lastShot ? { ...state.lastShot } : null,
    winnerPlayerIds: [...state.winnerPlayerIds],
    legal: {
      canPlace: isPlayer && state.phase === 'PLACING' && state.fleets[viewerSeat] === null,
      canFire:
        isPlayer &&
        state.phase === 'FIRING' &&
        state.turn.activePlayerId === state.playerIds[viewerSeat],
    },
  };
}
