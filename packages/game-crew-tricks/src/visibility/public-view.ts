import type { GameViewer } from '@bgp/game-core';
import type { SuitConfig } from '../domain/cards.js';
import type { CrewTricksPhase, CrewTricksState, SignalKind, TrickPlay } from '../domain/state.js';
import type { TaskCondition, TaskDef, TaskFailure, TaskStatus } from '../domain/tasks.js';
import { getLegalMoves, type LegalMoves } from '../rules/legal-moves.js';
import { cloneState, countTricksWon, getCard, getOwingPlayerId } from '../rules/players.js';
import { getTask, getTaskFailure, getTaskHolder, getTaskStatus } from '../rules/task.rules.js';

export interface CardView {
  id: string;
  suit: string;
  rank: number;
}

export interface TaskView {
  id: string;
  difficulty: number;
  condition: TaskCondition;
  /** Always OPEN while the task is still in the draft pool. */
  status: TaskStatus;
}

export interface SignalView {
  card: CardView;
  kind: SignalKind;
  /** How many tricks were finished when the signal was given: it was true then. */
  trickNumber: number;
  /** Whether the card is still in its holder's hand. */
  inHand: boolean;
}

export interface PlayerView {
  playerId: string;
  isCaptain: boolean;
  /** Others' hands are a count only. */
  handCount: number;
  tricksWon: number;
  tasks: TaskView[];
  signal: SignalView | null;
}

export interface TrickPlayView {
  playerId: string;
  card: CardView;
}

export interface TrickView {
  leaderId: string;
  /** Null for the trick still on the table. */
  winnerId: string | null;
  plays: TrickPlayView[];
}

export interface MyView {
  playerId: string;
  hand: CardView[];
  legal: LegalMoves;
}

export interface OutcomeView {
  result: 'WON' | 'LOST';
  failedTaskId: string | null;
  /** Why the failed task can no longer be done. Null for a win. */
  failure: TaskFailure | null;
}

export interface CrewTricksView {
  phase: CrewTricksPhase;
  mission: { id: string; difficulty: number };
  suits: SuitConfig[];
  trump: SuitConfig;
  trickCount: number;
  captainId: string;
  /** Who the match is waiting on, or null once it is over. */
  currentPlayerId: string | null;
  /** In seat order. */
  players: PlayerView[];
  /** The tasks nobody has taken yet. Empty once the draft is over. */
  draftPool: TaskView[];
  trick: TrickView;
  /** Every finished trick, oldest first. All of it was played face up. */
  tricks: TrickView[];
  outcome: OutcomeView | null;
  /** Null for spectators. */
  me: MyView | null;
}

function showCard(state: CrewTricksState, cardId: string): CardView {
  const card = getCard(state, cardId);
  return { id: cardId, suit: card.suit, rank: card.rank };
}

function showTask(task: TaskDef, status: TaskStatus): TaskView {
  return {
    id: task.id,
    difficulty: task.difficulty,
    condition: cloneState(task.condition),
    status,
  };
}

function showPlays(state: CrewTricksState, plays: TrickPlay[]): TrickPlayView[] {
  return plays.map((play) => ({
    playerId: play.playerId,
    card: showCard(state, play.cardId),
  }));
}

function showOutcome(state: CrewTricksState): OutcomeView | null {
  if (!state.outcome) return null;
  const { result, failedTaskId } = state.outcome;
  const task = failedTaskId === null ? undefined : getTask(state, failedTaskId);
  const holderId = failedTaskId === null ? null : getTaskHolder(state, failedTaskId);
  return {
    result,
    failedTaskId,
    failure: task && holderId !== null ? getTaskFailure(state, holderId, task) : null,
  };
}

function showLegal(legal: LegalMoves): LegalMoves {
  return {
    prompt: legal.prompt,
    taskIds: [...legal.taskIds],
    cardIds: [...legal.cardIds],
    signalCardIds: [...legal.signalCardIds],
  };
}

/**
 * What a viewer may know. Hands are the only secret: a player sees their own, and everyone
 * else's as a count. Built field by field so that nothing added to the state leaks by default.
 */
export function getPublicView(state: CrewTricksState, viewer: GameViewer): CrewTricksView {
  const viewerId = viewer.type === 'player' ? viewer.playerId : null;
  const me = viewerId === null ? undefined : state.players[viewerId];

  return {
    phase: state.phase,
    mission: { id: state.setup.missionId, difficulty: state.setup.difficulty },
    suits: state.setup.suits.map((suit) => ({ id: suit.id, maxRank: suit.maxRank })),
    trump: { id: state.setup.trump.id, maxRank: state.setup.trump.maxRank },
    trickCount: state.setup.trickCount,
    captainId: state.captainId,
    currentPlayerId: getOwingPlayerId(state),
    players: state.seatOrder.flatMap((playerId) => {
      const player = state.players[playerId];
      if (!player) return [];
      return [
        {
          playerId,
          isCaptain: playerId === state.captainId,
          handCount: player.hand.length,
          tricksWon: countTricksWon(state, playerId),
          tasks: player.taskIds.flatMap((taskId) => {
            const task = getTask(state, taskId);
            return task ? [showTask(task, getTaskStatus(state, playerId, task))] : [];
          }),
          signal: player.signal
            ? {
                card: showCard(state, player.signal.cardId),
                kind: player.signal.kind,
                trickNumber: player.signal.trickNumber,
                inHand: player.hand.includes(player.signal.cardId),
              }
            : null,
        },
      ];
    }),
    draftPool: (state.draft?.pool ?? []).flatMap((taskId) => {
      const task = getTask(state, taskId);
      return task ? [showTask(task, 'OPEN')] : [];
    }),
    trick: {
      leaderId: state.trick.leaderId,
      winnerId: null,
      plays: showPlays(state, state.trick.plays),
    },
    tricks: state.tricks.map((trick) => ({
      leaderId: trick.leaderId,
      winnerId: trick.winnerId,
      plays: showPlays(state, trick.plays),
    })),
    outcome: showOutcome(state),
    me:
      viewerId !== null && me
        ? {
            playerId: viewerId,
            hand: me.hand.map((cardId) => showCard(state, cardId)),
            legal: showLegal(getLegalMoves(state, viewerId)),
          }
        : null,
  };
}
