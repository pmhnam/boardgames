import { GameRuleError } from '@bgp/game-core';
import { describe, expect, it } from 'vitest';
import {
  BanTauGame,
  BanTauRuleCodes,
  checkFleet,
  checkPlacement,
  type ShipPlacement,
} from '../src/index.js';
import { context, FLEET, firing, P1, P2, placing, STACKED, STANDING } from './fixtures/states.js';

const engine = BanTauGame.engine;

function place(ships: ShipPlacement[]) {
  return { type: 'PLACE_FLEET' as const, ships };
}

function codeOf(state = placing(), ships = STACKED, actor = P1) {
  const result = engine.validateAction(state, place(ships), context(actor));
  return result.valid ? null : result.code;
}

describe('placing a fleet', () => {
  it('accepts a fleet that fits, with ships touching', () => {
    expect(codeOf()).toBeNull();
    expect(checkFleet(STACKED, FLEET, 10)).toEqual({ ok: true });
  });

  it('refuses a fleet with a ship missing or one too many', () => {
    expect(codeOf(placing(), STACKED.slice(1))).toBe(BanTauRuleCodes.InvalidFleet);
    expect(codeOf(placing(), [...STACKED, { row: 9, col: 0, orientation: 'H' }])).toBe(
      BanTauRuleCodes.InvalidFleet,
    );
    expect(checkFleet(STACKED.slice(1), FLEET, 10)).toEqual({
      ok: false,
      problem: 'COUNT',
      ship: null,
    });
  });

  it('refuses a ship that runs off the board', () => {
    const ships = STACKED.map((ship, index) => (index === 0 ? { ...ship, col: 6 } : ship));
    expect(codeOf(placing(), ships)).toBe(BanTauRuleCodes.InvalidFleet);
    expect(checkFleet(ships, FLEET, 10)).toEqual({ ok: false, problem: 'OFF_BOARD', ship: 0 });
    expect(checkPlacement([], { row: -1, col: 0, orientation: 'V' }, 2, 10)).toBe('OFF_BOARD');
  });

  it('refuses two ships on one square', () => {
    const ships = STACKED.map((ship, index) =>
      index === 4 ? { row: 0, col: 4, orientation: 'V' as const } : ship,
    );
    expect(codeOf(placing(), ships)).toBe(BanTauRuleCodes.InvalidFleet);
    expect(checkFleet(ships, FLEET, 10)).toEqual({ ok: false, problem: 'OVERLAP', ship: 4 });
  });

  it('refuses a second fleet from the same player', () => {
    expect(codeOf(placing({ fleets: [STACKED, null] }))).toBe(BanTauRuleCodes.AlreadyPlaced);
  });

  it('refuses a fleet once the shooting has started, or after the end', () => {
    expect(codeOf(firing())).toBe(BanTauRuleCodes.WrongPhase);
    expect(codeOf(firing({ phase: 'FINISHED' }))).toBe(BanTauRuleCodes.GameNotPlaying);
  });

  it('refuses a fleet from someone not seated', () => {
    expect(codeOf(placing(), STACKED, 'p9')).toBe(BanTauRuleCodes.NotYourTurn);
  });

  it('waits for both fleets, in either order, before the shooting starts', () => {
    const first = engine.applyAction(placing(), place(STACKED), context(P2));
    expect(first.phase).toBe('PLACING');
    expect(first.fleets).toEqual([null, STACKED]);
    expect(engine.getCurrentPlayerIds(first)).toEqual([P1]);

    const both = engine.applyAction(first, place(STANDING), context(P1));
    expect(both.phase).toBe('FIRING');
    expect(both.fleets).toEqual([STANDING, STACKED]);
    expect(engine.getCurrentPlayerIds(both)).toEqual([both.startingPlayerId]);
  });

  it('asks both players at once for their fleets', () => {
    expect(engine.getCurrentPlayerIds(placing())).toEqual([P1, P2]);
  });

  it('throws the rule code when applying an illegal fleet', () => {
    expect(() => engine.applyAction(placing(), place([]), context(P1))).toThrow(GameRuleError);
  });
});
