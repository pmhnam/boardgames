import type { GameActionContext, GameValidationResult } from '@bgp/game-core';
import type { NoiTuAction } from '../domain/actions.js';
import { NoiTuRuleCodes, type NoiTuRuleCode } from '../domain/errors.js';
import type { NoiTuState } from '../domain/state.js';
import { firstSyllable, normalizeWord } from '../dictionary/normalize.js';
import { dueAt, isEliminated } from '../rules/turn.rules.js';
import { isKnownWord, syllableToFollow, usedWords } from '../rules/word.rules.js';

const OK: GameValidationResult = { valid: true };

function refuse(code: NoiTuRuleCode, message: string): GameValidationResult {
  return { valid: false, code, message };
}

function isPast(now: string, at: string): boolean {
  return Date.parse(now) >= Date.parse(at);
}

export function validateAction(
  state: Readonly<NoiTuState>,
  action: Readonly<NoiTuAction>,
  context: GameActionContext,
): GameValidationResult {
  if (state.speakerId === null) return refuse(NoiTuRuleCodes.GameOver, 'The game is over.');
  const actor = context.actorPlayerId;
  if (!state.playerIds.includes(actor)) {
    return refuse(NoiTuRuleCodes.NotAPlayer, 'You are not playing in this game.');
  }

  if (action.type === 'TIMEOUT') {
    return isPast(context.now, dueAt(state))
      ? OK
      : refuse(NoiTuRuleCodes.NotDue, 'There is still time left.');
  }

  if (isEliminated(state, actor)) {
    return refuse(NoiTuRuleCodes.Eliminated, 'You are out of this game.');
  }

  if (action.type === 'VOTE') {
    const vote = state.vote;
    if (!vote) return refuse(NoiTuRuleCodes.NoVoteOpen, 'There is no word to vote on.');
    if (!vote.voterIds.includes(actor)) {
      return refuse(NoiTuRuleCodes.NotAVoter, 'You cannot vote on your own word.');
    }
    if (vote.ballots.some((ballot) => ballot.playerId === actor)) {
      return refuse(NoiTuRuleCodes.AlreadyVoted, 'You have already voted.');
    }
    if (isPast(context.now, vote.deadline)) {
      return refuse(NoiTuRuleCodes.TimeUp, 'Voting has closed.');
    }
    return OK;
  }

  if (actor !== state.speakerId) {
    return refuse(NoiTuRuleCodes.NotYourTurn, 'It is not your turn.');
  }
  if (state.vote) {
    return refuse(NoiTuRuleCodes.VoteInProgress, 'Wait for the vote on your word.');
  }
  if (action.type === 'GIVE_UP') return OK;

  if (isPast(context.now, state.turnDeadline)) {
    return refuse(NoiTuRuleCodes.TimeUp, 'Your time is up.');
  }
  return validateWord(state, action.word);
}

/** Whether `raw` may be said next, by whoever's turn it is. */
export function validateWord(state: Readonly<NoiTuState>, raw: string): GameValidationResult {
  const word = normalizeWord(raw);
  if (word === null) {
    return refuse(NoiTuRuleCodes.NotTwoSyllables, 'Say a word of exactly two syllables.');
  }
  if (firstSyllable(word) !== syllableToFollow(state.chain)) {
    return refuse(
      NoiTuRuleCodes.WrongStartSyllable,
      `The word must start with "${syllableToFollow(state.chain)}".`,
    );
  }
  if (usedWords(state.chain).has(word)) {
    return refuse(NoiTuRuleCodes.AlreadyUsed, 'That word has already been said.');
  }
  if (state.rules.removedWords.includes(word)) {
    return refuse(NoiTuRuleCodes.WordBanned, 'That word is not allowed.');
  }
  if (state.dictionaryOnly && !isKnownWord(state.rules, word)) {
    return refuse(
      NoiTuRuleCodes.NotInDictionary,
      'Your vote this turn was spent: only dictionary words now.',
    );
  }
  return OK;
}
