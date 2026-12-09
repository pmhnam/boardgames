import { runMatch, seats, type ScriptedAction } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { lastSyllable } from '../src/dictionary/normalize.js';
import { knownContinuations } from '../src/rules/word.rules.js';
import type { NoiTuAction, NoiTuState } from '../src/index.js';
import { START, at, engine } from './fixtures/states.js';

/**
 * Plays a whole match by a simple script: each speaker says the first known word that fits,
 * a few seconds in, or lets the clock run out when there is none, until one player is left.
 */
function scriptedMatch(
  seed: string,
  players: number,
): { state: NoiTuState; actions: ScriptedAction<NoiTuAction>[] } {
  let state = engine.createInitialState({
    gameId: 'g',
    players: seats(players),
    seed,
    config: engine.defaultConfig,
    settings: { turnSeconds: 20 },
    now: START,
  });
  const actions: ScriptedAction<NoiTuAction>[] = [];
  let clock = 0;
  for (let step = 0; step < 400 && engine.getGameStatus(state) === 'playing'; step++) {
    const speakerId = state.speakerId as string;
    const used = new Set(state.chain.map((link) => link.word));
    const word = knownContinuations(state.rules, lastSyllable(state.chain.at(-1)!.word), used)[0];
    // Every fifth turn, the speaker freezes and the platform times them out.
    const freeze = word === undefined || step % 5 === 4;
    clock = freeze ? Date.parse(state.turnDeadline) - Date.parse(START) : clock + 2000;
    const scripted: ScriptedAction<NoiTuAction> = {
      playerId: speakerId,
      action: freeze ? { type: 'TIMEOUT' } : { type: 'SAY', word: word as string },
      now: at(clock / 1000),
    };
    actions.push(scripted);
    state = engine.applyAction(state, scripted.action, {
      actorPlayerId: scripted.playerId,
      requestId: `r${step}`,
      now: scripted.now as string,
    });
  }
  return { state, actions };
}

describe('a whole Nối Từ match', () => {
  it('plays to one winner, never mutating a state, and replays to the same end', () => {
    const { state, actions } = scriptedMatch('whole', 4);
    expect(engine.getGameStatus(state)).toBe('finished');
    expect(state.eliminations).toHaveLength(3);

    const replayed = runMatch(engine, {
      seed: 'whole',
      players: seats(4),
      settings: { turnSeconds: 20 },
      now: START,
      actions,
    });
    expect(replayed).toEqual(state);
  });

  it('keeps its invariants over many seeds', () => {
    for (const seed of ['i1', 'i2', 'i3', 'i4', 'i5']) {
      const { state } = scriptedMatch(seed, 3);
      const words = state.chain.map((link) => link.word);
      expect(new Set(words).size).toBe(words.length);
      for (let i = 1; i < state.chain.length; i++) {
        const link = state.chain[i]!;
        if (link.playerId === null) continue;
        expect(link.word.split(' ')[0]).toBe(lastSyllable(state.chain[i - 1]!.word));
      }
      const result = engine.getResult(state)!;
      expect(result.winnerPlayerIds).toHaveLength(1);
      expect(Object.values(result.scores!).every(Number.isFinite)).toBe(true);
    }
  }, 20_000);
});
