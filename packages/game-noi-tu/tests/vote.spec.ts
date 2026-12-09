import { describe, expect, it } from 'vitest';
import { NoiTuRuleCodes, type NoiTuState } from '../src/index.js';
import { P1, P2, P3, at, engine, play, refusal, stateAt } from './fixtures/states.js';

const UNKNOWN = 'sinh mèo';

function voting(players = 3): NoiTuState {
  return play(stateAt(['học sinh'], P1, { players }), P1, { type: 'SAY', word: UNKNOWN }, 5);
}

describe('voting on a word the dictionary does not know', () => {
  it('waits for every voter, then lets the word through on a majority', () => {
    let state = play(voting(), P2, { type: 'VOTE', accept: true }, 6);
    expect(state.vote?.ballots).toEqual([{ playerId: P2, accept: true }]);
    expect(engine.getCurrentPlayerIds(state)).toEqual([P3]);

    state = play(state, P3, { type: 'VOTE', accept: true }, 7);
    expect(state.vote).toBeNull();
    expect(state.chain.at(-1)).toEqual({ word: UNKNOWN, playerId: P1, viaVote: true });
    expect(state.speakerId).toBe(P2);
    expect(state.turnDeadline).toBe(at(27));
    expect(state.lastVote).toMatchObject({ word: UNKNOWN, accepted: true });
  });

  it('refuses the word on a tie, and the speaker carries on with the time they had', () => {
    let state = play(voting(), P2, { type: 'VOTE', accept: true }, 6);
    state = play(state, P3, { type: 'VOTE', accept: false }, 9);
    expect(state.vote).toBeNull();
    expect(state.lastVote).toMatchObject({ word: UNKNOWN, accepted: false });
    expect(state.speakerId).toBe(P1);
    expect(state.turnDeadline).toBe(at(24));
    expect(state.dictionaryOnly).toBe(true);
    expect(state.chain.at(-1)?.word).toBe('học sinh');
  });

  it('allows one vote a turn: after losing it, only dictionary words', () => {
    let state = play(voting(2), P2, { type: 'VOTE', accept: false }, 6);
    expect(refusal(state, P1, { type: 'SAY', word: 'sinh chó' }, 7)).toBe(
      NoiTuRuleCodes.NotInDictionary,
    );
    state = play(state, P1, { type: 'SAY', word: 'sinh viên' }, 7);
    expect(state.speakerId).toBe(P2);
    expect(state.dictionaryOnly).toBe(false);
  });

  it('settles with the ballots in when voting time runs out; none means refused', () => {
    const state = voting();
    expect(refusal(state, P2, { type: 'TIMEOUT' }, 19)).toBe(NoiTuRuleCodes.NotDue);
    const settled = play(state, P2, { type: 'TIMEOUT' }, 20);
    expect(settled.lastVote).toMatchObject({ accepted: false, ballots: [] });
    expect(settled.speakerId).toBe(P1);

    const oneYes = play(
      play(state, P2, { type: 'VOTE', accept: true }, 6),
      P3,
      { type: 'TIMEOUT' },
      20,
    );
    expect(oneYes.lastVote).toMatchObject({ accepted: true });
    expect(oneYes.chain.at(-1)?.word).toBe(UNKNOWN);
  });

  it.each([
    ['the speaker', P1, NoiTuRuleCodes.NotAVoter],
    ['someone not playing', 'p9', NoiTuRuleCodes.NotAPlayer],
  ])('is not for %s', (_, playerId, code) => {
    expect(refusal(voting(), playerId, { type: 'VOTE', accept: true })).toBe(code);
  });

  it('takes one ballot per voter, and none once voting has closed', () => {
    const state = play(voting(), P2, { type: 'VOTE', accept: true }, 6);
    expect(refusal(state, P2, { type: 'VOTE', accept: false }, 7)).toBe(
      NoiTuRuleCodes.AlreadyVoted,
    );
    expect(refusal(state, P3, { type: 'VOTE', accept: false }, 20)).toBe(NoiTuRuleCodes.TimeUp);
  });

  it('cannot be voted on with no vote open', () => {
    expect(refusal(stateAt(['học sinh'], P1), P2, { type: 'VOTE', accept: true })).toBe(
      NoiTuRuleCodes.NoVoteOpen,
    );
  });
});
