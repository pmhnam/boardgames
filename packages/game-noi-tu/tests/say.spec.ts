import { describe, expect, it } from 'vitest';
import { inDictionary } from '../src/dictionary/lookup.js';
import { DEFAULT_NOI_TU_CONFIG, NoiTuRuleCodes } from '../src/index.js';
import { P1, P2, P3, at, play, refusal, stateAt } from './fixtures/states.js';

/** Well formed, follows "sinh", and not in the dictionary. */
const UNKNOWN = 'sinh mèo';

describe('saying a word', () => {
  it('needs an unknown word to really be unknown', () => {
    expect(inDictionary('sinh viên')).toBe(true);
    expect(inDictionary(UNKNOWN)).toBe(false);
  });

  it('adds a dictionary word to the chain and passes the turn on with a fresh clock', () => {
    const state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: ' Sinh  Viên ' }, 4);
    expect(state.chain.at(-1)).toEqual({ word: 'sinh viên', playerId: P1, viaVote: false });
    expect(state.speakerId).toBe(P2);
    expect(state.turnDeadline).toBe(at(24));
  });

  it('goes round the table, back to the first seat', () => {
    const state = play(stateAt(['học sinh'], P3), P3, { type: 'SAY', word: 'sinh viên' });
    expect(state.speakerId).toBe(P1);
  });

  it('accepts a word the operator added, without a vote', () => {
    const config = { ...DEFAULT_NOI_TU_CONFIG, addedWords: [UNKNOWN] };
    const state = play(stateAt(['học sinh'], P1, { config }), P1, { type: 'SAY', word: UNKNOWN });
    expect(state.vote).toBeNull();
    expect(state.chain.at(-1)?.word).toBe(UNKNOWN);
  });

  it.each([
    ['one syllable', 'sinh', NoiTuRuleCodes.NotTwoSyllables],
    ['three syllables', 'sinh viên mới', NoiTuRuleCodes.NotTwoSyllables],
    ['not letters', 'sinh 2', NoiTuRuleCodes.NotTwoSyllables],
    ['the wrong start', 'viên chức', NoiTuRuleCodes.WrongStartSyllable],
    ['the right syllable with another tone', 'sính viên', NoiTuRuleCodes.WrongStartSyllable],
  ])('refuses %s', (_, word, code) => {
    expect(refusal(stateAt(['học sinh'], P1), P1, { type: 'SAY', word })).toBe(code);
  });

  it('refuses a word already said, however it is spelled', () => {
    const state = stateAt(['học sinh', 'sinh học', 'học sinh'], P1);
    expect(refusal(state, P1, { type: 'SAY', word: 'Sinh Học' })).toBe(NoiTuRuleCodes.AlreadyUsed);
  });

  it('refuses a word the operator removed, even from the dictionary', () => {
    const config = { ...DEFAULT_NOI_TU_CONFIG, removedWords: ['sinh viên'] };
    expect(
      refusal(stateAt(['học sinh'], P1, { config }), P1, { type: 'SAY', word: 'sinh viên' }),
    ).toBe(NoiTuRuleCodes.WordBanned);
  });

  it('is only for the speaker', () => {
    expect(refusal(stateAt(['học sinh'], P1), P2, { type: 'SAY', word: 'sinh viên' })).toBe(
      NoiTuRuleCodes.NotYourTurn,
    );
    expect(refusal(stateAt(['học sinh'], P1), 'p9', { type: 'SAY', word: 'sinh viên' })).toBe(
      NoiTuRuleCodes.NotAPlayer,
    );
  });

  it('is refused once the time is up', () => {
    expect(refusal(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: 'sinh viên' }, 20)).toBe(
      NoiTuRuleCodes.TimeUp,
    );
  });

  it('puts an unknown word to the others, stopping the clock', () => {
    const state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: UNKNOWN }, 5);
    expect(state.vote).toEqual({
      word: UNKNOWN,
      playerId: P1,
      deadline: at(20),
      remainingMs: 15_000,
      voterIds: [P2, P3],
      ballots: [],
    });
    expect(state.chain.at(-1)?.word).toBe('học sinh');
    expect(refusal(state, P1, { type: 'SAY', word: 'sinh viên' })).toBe(
      NoiTuRuleCodes.VoteInProgress,
    );
    expect(refusal(state, P1, { type: 'GIVE_UP' })).toBe(NoiTuRuleCodes.VoteInProgress);
  });
});
