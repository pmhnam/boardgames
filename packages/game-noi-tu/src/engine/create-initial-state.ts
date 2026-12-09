import { createSeededRandom, type CreateInitialStateInput } from '@bgp/game-core';
import type { NoiTuConfig, NoiTuSettings } from '../domain/game-config.js';
import type { NoiTuState } from '../domain/state.js';
import { drawStartWord } from '../random/start-word.js';
import { addMs } from '../rules/turn.rules.js';

/** Only for engine tests that leave the start time out: the platform always gives one. */
const EPOCH = '1970-01-01T00:00:00.000Z';

export function createInitialState(
  input: CreateInitialStateInput<NoiTuConfig, NoiTuSettings>,
): NoiTuState {
  const playerIds = [...input.players].sort((a, b) => a.seat - b.seat).map((p) => p.playerId);
  const rules = {
    turnMs: input.settings.turnSeconds * 1000,
    voteMs: input.config.voteSeconds * 1000,
    addedWords: [...input.config.addedWords],
    removedWords: [...input.config.removedWords],
  };
  const start = drawStartWord(input.seed, 0, rules, new Set());
  const now = input.now ?? EPOCH;
  return {
    playerIds,
    eliminations: [],
    chain: [{ word: start, playerId: null, viaVote: false }],
    speakerId: createSeededRandom(`${input.seed}:first`).pick(playerIds),
    turnDeadline: addMs(now, rules.turnMs),
    dictionaryOnly: false,
    vote: null,
    lastVote: null,
    startDraws: 1,
    seed: input.seed,
    rules,
    winnerId: null,
  };
}
