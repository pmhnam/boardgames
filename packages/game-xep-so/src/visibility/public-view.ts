import type { GameViewer } from '@bgp/game-core';
import type { LastMove, XepSoState } from '../domain/state.js';
import { tileOf, type Tile } from '../domain/tiles.js';
import { readSet } from '../rules/set.rules.js';
import { hasOpened, rackOf } from '../rules/turn.rules.js';
import { finalScores, rackPoints, winnerIds } from '../scoring/score.js';

export interface XepSoPlayerView {
  playerId: string;
  tileCount: number;
  opened: boolean;
  /** Shown to everyone once the match is over; null until then. */
  final: { rack: Tile[]; rackPoints: number; score: number } | null;
}

export interface XepSoSetView {
  kind: 'RUN' | 'GROUP';
  tiles: Tile[];
}

export interface XepSoLastMoveView {
  type: LastMove['type'];
  playerId: string;
  /** What was played. Empty for a draw or a pass. */
  playedTileIds: string[];
  /** The tile drawn, for the player who drew it and nobody else. */
  drawnTileId: string | null;
  timedOut: boolean;
}

export interface XepSoView {
  phase: 'PLAYING' | 'FINISHED';
  /** Seat order. */
  players: XepSoPlayerView[];
  table: XepSoSetView[];
  poolCount: number;
  activePlayerId: string;
  turnNumber: number;
  /** Null without a clock, or once the match is over. */
  turnDeadline: string | null;
  turnSeconds: number | null;
  maxValue: number;
  openingPoints: number;
  lastMove: XepSoLastMoveView | null;
  /** The viewer's own seat; null for anyone watching. */
  me: { rack: Tile[]; opened: boolean } | null;
  ending: 'RACK_EMPTY' | 'STUCK' | null;
  winnerIds: string[];
  /** What the viewer may do now. */
  legal: { play: boolean; draw: boolean; pass: boolean };
}

export function getPublicView(state: Readonly<XepSoState>, viewer: GameViewer): XepSoView {
  const finished = state.ending !== null;
  const viewerId =
    viewer.type === 'player' && state.playerIds.includes(viewer.playerId) ? viewer.playerId : null;
  const moving = !finished && viewerId === state.activePlayerId;
  const scores = finished ? finalScores(state) : null;

  return {
    phase: finished ? 'FINISHED' : 'PLAYING',
    players: state.playerIds.map((playerId) => {
      const rack = rackOf(state, playerId);
      return {
        playerId,
        tileCount: rack.length,
        opened: hasOpened(state, playerId),
        final: scores
          ? {
              rack: rack.map(tileOf),
              rackPoints: rackPoints(rack, state.rules),
              score: scores[playerId] ?? 0,
            }
          : null,
      };
    }),
    table: state.table.map((set) => {
      const tiles = set.map(tileOf);
      return { kind: readSet(tiles, state.rules.maxValue)?.kind ?? 'RUN', tiles };
    }),
    poolCount: state.pool.length,
    activePlayerId: state.activePlayerId,
    turnNumber: state.turnNumber,
    turnDeadline: state.turnDeadline,
    turnSeconds: state.rules.turnMs === null ? null : state.rules.turnMs / 1000,
    maxValue: state.rules.maxValue,
    openingPoints: state.rules.openingPoints,
    lastMove: viewLastMove(state.lastMove, viewerId),
    me: viewerId
      ? { rack: rackOf(state, viewerId).map(tileOf), opened: hasOpened(state, viewerId) }
      : null,
    ending: state.ending,
    winnerIds: finished ? winnerIds(state) : [],
    legal: {
      play: moving,
      draw: moving && state.pool.length > 0,
      pass: moving && state.pool.length === 0,
    },
  };
}

function viewLastMove(
  lastMove: Readonly<LastMove> | null,
  viewerId: string | null,
): XepSoLastMoveView | null {
  if (!lastMove) return null;
  return {
    type: lastMove.type,
    playerId: lastMove.playerId,
    playedTileIds: lastMove.type === 'PLAY' ? [...lastMove.tileIds] : [],
    drawnTileId:
      lastMove.type === 'DRAW' && lastMove.playerId === viewerId ? lastMove.tileId : null,
    timedOut: lastMove.type === 'PLAY' ? false : lastMove.timedOut,
  };
}
