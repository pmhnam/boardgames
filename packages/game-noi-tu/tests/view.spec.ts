import { describe, expect, it } from 'vitest';
import { P1, P2, P3, engine, play, stateAt } from './fixtures/states.js';

describe('the Nối Từ view', () => {
  it('says what to follow and what the viewer may do', () => {
    const state = stateAt(['học sinh'], P1);
    const mine = engine.getPublicView(state, { type: 'player', playerId: P1 });
    expect(mine).toMatchObject({
      phase: 'SAYING',
      syllable: 'sinh',
      speakerId: P1,
      turnSeconds: 20,
      legal: { say: true, vote: false, giveUp: true },
    });
    const theirs = engine.getPublicView(state, { type: 'player', playerId: P2 });
    expect(theirs.legal).toEqual({ say: false, vote: false, giveUp: false });
    const spectator = engine.getPublicView(state, { type: 'spectator' });
    expect(spectator.legal).toEqual({ say: false, vote: false, giveUp: false });
  });

  it('shows who has voted but not how, until the vote is settled', () => {
    let state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: 'sinh mèo' });
    state = play(state, P2, { type: 'VOTE', accept: false });
    const view = engine.getPublicView(state, { type: 'player', playerId: P3 });
    expect(view.phase).toBe('VOTING');
    expect(view.vote).toMatchObject({ word: 'sinh mèo', voterIds: [P2, P3], votedIds: [P2] });
    expect(JSON.stringify(view)).not.toContain('"accept"');
    expect(view.legal.vote).toBe(true);
    expect(engine.getPublicView(state, { type: 'player', playerId: P2 }).legal.vote).toBe(false);

    state = play(state, P3, { type: 'VOTE', accept: true });
    const settled = engine.getPublicView(state, { type: 'spectator' });
    expect(settled.lastVote).toEqual({
      word: 'sinh mèo',
      playerId: P1,
      accepted: false,
      ballots: [
        { playerId: P2, accept: false },
        { playerId: P3, accept: true },
      ],
    });
  });

  it('marks who is out and counts everyone’s words', () => {
    let state = play(stateAt(['học sinh'], P1), P1, { type: 'SAY', word: 'sinh viên' });
    state = play(state, P2, { type: 'GIVE_UP' });
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(view.players).toEqual([
      { playerId: P1, out: false, outReason: null, words: 1 },
      { playerId: P2, out: true, outReason: 'GIVE_UP', words: 0 },
      { playerId: P3, out: false, outReason: null, words: 0 },
    ]);
    expect(engine.getPublicView(state, { type: 'player', playerId: P2 }).legal).toEqual({
      say: false,
      vote: false,
      giveUp: false,
    });
  });

  it('leaves the seed out', () => {
    const view = engine.getPublicView(stateAt(['học sinh'], P1), { type: 'spectator' });
    expect(JSON.stringify(view)).not.toContain('seed');
  });
});
