import { GameRuleError, type GameActionContext } from '@bgp/game-core';
import type { NoiTuAction } from '../domain/actions.js';
import type { Elimination, NoiTuState } from '../domain/state.js';
import { normalizeWord } from '../dictionary/normalize.js';
import { drawStartWord } from '../random/start-word.js';
import { addMs, aliveIds, msUntil, nextAlive } from '../rules/turn.rules.js';
import { isAccepted, pendingVoterIds } from '../rules/vote.rules.js';
import { isKnownWord, usedWords } from '../rules/word.rules.js';
import { validateAction } from './validate-action.js';

export function applyAction(
  state: Readonly<NoiTuState>,
  action: Readonly<NoiTuAction>,
  context: GameActionContext,
): NoiTuState {
  const validation = validateAction(state, action, context);
  if (!validation.valid) throw new GameRuleError(validation.code, validation.message);
  const now = context.now;

  switch (action.type) {
    case 'SAY':
      return say(state, normalizeWord(action.word) as string, now);
    case 'VOTE': {
      const vote = state.vote!;
      const voted = {
        ...state,
        vote: {
          ...vote,
          ballots: [...vote.ballots, { playerId: context.actorPlayerId, accept: action.accept }],
        },
      };
      return pendingVoterIds(voted.vote).length === 0 ? settleVote(voted, now) : voted;
    }
    case 'GIVE_UP':
      return eliminate(state, 'GIVE_UP', now);
    case 'TIMEOUT':
      return state.vote ? settleVote(state, now) : eliminate(state, 'TIMEOUT', now);
  }
}

function say(state: Readonly<NoiTuState>, word: string, now: string): NoiTuState {
  const speakerId = state.speakerId as string;
  if (isKnownWord(state.rules, word)) return acceptWord(state, word, false, now);
  return {
    ...state,
    vote: {
      word,
      playerId: speakerId,
      deadline: addMs(now, state.rules.voteMs),
      remainingMs: msUntil(now, state.turnDeadline),
      voterIds: aliveIds(state).filter((id) => id !== speakerId),
      ballots: [],
    },
  };
}

/** The word joins the chain and the turn passes on round the table. */
function acceptWord(
  state: Readonly<NoiTuState>,
  word: string,
  viaVote: boolean,
  now: string,
): NoiTuState {
  const speakerId = state.speakerId as string;
  return {
    ...state,
    chain: [...state.chain, { word, playerId: speakerId, viaVote }],
    speakerId: nextAlive(state, speakerId),
    turnDeadline: addMs(now, state.rules.turnMs),
    dictionaryOnly: false,
    vote: null,
  };
}

/** Counts the ballots in (all of them, or those in when time ran out). */
function settleVote(state: Readonly<NoiTuState>, now: string): NoiTuState {
  const vote = state.vote!;
  const accepted = isAccepted(vote.ballots);
  const settled: NoiTuState = {
    ...state,
    lastVote: { word: vote.word, playerId: vote.playerId, accepted, ballots: [...vote.ballots] },
  };
  if (accepted) return acceptWord(settled, vote.word, true, now);
  // Refused: the speaker carries on with the time they had, dictionary words only.
  return {
    ...settled,
    vote: null,
    turnDeadline: addMs(now, vote.remainingMs),
    dictionaryOnly: true,
  };
}

/**
 * The speaker goes out. With one player left the game is over; otherwise the next player
 * starts afresh from a newly drawn word, since the syllable that beat one player is a poor
 * one to hand on.
 */
function eliminate(
  state: Readonly<NoiTuState>,
  reason: Elimination['reason'],
  now: string,
): NoiTuState {
  const speakerId = state.speakerId as string;
  const out: NoiTuState = {
    ...state,
    eliminations: [
      ...state.eliminations,
      { playerId: speakerId, reason, atLink: state.chain.length },
    ],
    vote: null,
    dictionaryOnly: false,
  };
  const left = aliveIds(out);
  if (left.length <= 1) {
    return { ...out, speakerId: null, winnerId: left[0] ?? null };
  }
  const start = drawStartWord(state.seed, state.startDraws, state.rules, usedWords(state.chain));
  return {
    ...out,
    chain: [...state.chain, { word: start, playerId: null, viaVote: false }],
    speakerId: nextAlive(out, speakerId),
    turnDeadline: addMs(now, state.rules.turnMs),
    startDraws: state.startDraws + 1,
  };
}
