import { describe, expect, it } from 'vitest';
import { BanTauGame, BanTauRuleCodes } from '../src/index.js';
import { allButOne, context, firing, P1, P2, placing } from './fixtures/states.js';

const engine = BanTauGame.engine;

function fire(row: number, col: number) {
  return { type: 'FIRE' as const, row, col };
}

function codeOf(state = firing(), row = 9, col = 9, actor = P1) {
  const result = engine.validateAction(state, fire(row, col), context(actor));
  return result.valid ? null : result.code;
}

describe('firing', () => {
  it('lets the player whose turn it is fire at any new square', () => {
    expect(codeOf()).toBeNull();
  });

  it('refuses a shot out of turn', () => {
    expect(codeOf(firing(), 9, 9, P2)).toBe(BanTauRuleCodes.NotYourTurn);
  });

  it('refuses a shot before both fleets are placed', () => {
    expect(codeOf(placing())).toBe(BanTauRuleCodes.WrongPhase);
  });

  it('refuses a shot after the end', () => {
    expect(codeOf(firing({ phase: 'FINISHED' }))).toBe(BanTauRuleCodes.GameNotPlaying);
  });

  it('refuses a square off the board', () => {
    expect(codeOf(firing(), 10, 0)).toBe(BanTauRuleCodes.InvalidCell);
    expect(codeOf(firing(), 0, -1)).toBe(BanTauRuleCodes.InvalidCell);
  });

  it('refuses a square already fired at by the same player', () => {
    const state = firing({ shots: [[{ row: 9, col: 9 }], []] });
    expect(codeOf(state)).toBe(BanTauRuleCodes.AlreadyFired);
    // The other player's shots into the other waters do not count.
    expect(codeOf(firing({ shots: [[], [{ row: 9, col: 9 }]] }))).toBeNull();
  });

  it('passes the turn on a miss', () => {
    const next = engine.applyAction(firing(), fire(9, 9), context(P1));
    expect(next.shots).toEqual([[{ row: 9, col: 9 }], []]);
    expect(next.lastShot).toEqual({
      playerId: P1,
      row: 9,
      col: 9,
      result: 'MISS',
      shipLength: null,
    });
    expect(next.turn).toEqual({ number: 2, activePlayerId: P2 });
  });

  it('keeps the turn on a hit when hits shoot again', () => {
    const next = engine.applyAction(firing(), fire(0, 0), context(P1));
    expect(next.lastShot).toEqual({ playerId: P1, row: 0, col: 0, result: 'HIT', shipLength: 5 });
    expect(next.turn).toEqual({ number: 1, activePlayerId: P1 });
  });

  it('passes the turn on a hit when every turn is one shot', () => {
    const next = engine.applyAction(firing({ hitShootsAgain: false }), fire(0, 0), context(P1));
    expect(next.lastShot?.result).toBe('HIT');
    expect(next.turn).toEqual({ number: 2, activePlayerId: P2 });
  });

  it('reports a ship as sunk when its last square is hit', () => {
    // P2's two-square ship stands in column 4.
    const state = firing({ shots: [[{ row: 0, col: 4 }], []] });
    const next = engine.applyAction(state, fire(1, 4), context(P1));
    expect(next.lastShot).toEqual({ playerId: P1, row: 1, col: 4, result: 'SUNK', shipLength: 2 });
    expect(next.phase).toBe('FIRING');
  });

  it('ends the match when the last ship sinks, with the shooter as winner', () => {
    const state = firing({ shots: [allButOne(), []] });
    const next = engine.applyAction(state, fire(1, 4), context(P1));
    expect(next.phase).toBe('FINISHED');
    expect(next.winnerPlayerIds).toEqual([P1]);
    expect(engine.getGameStatus(next)).toBe('finished');
    expect(engine.getCurrentPlayerIds(next)).toEqual([]);
    expect(engine.getResult(next)).toEqual({ winnerPlayerIds: [P1], scores: { p1: 17, p2: 0 } });
  });

  it('has no result while the match is on', () => {
    expect(engine.getResult(firing())).toBeNull();
  });
});
