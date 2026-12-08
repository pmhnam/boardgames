import { describe, expect, it } from 'vitest';
import { BanTauGame } from '../src/index.js';
import { allButOne, firing, P1, P2, placing, STACKED } from './fixtures/states.js';

const engine = BanTauGame.engine;
const asP1 = { type: 'player', playerId: P1 } as const;

describe('the view', () => {
  it('shows a player their own fleet and none of the other while fleets are hidden', () => {
    const view = engine.getPublicView(placing({ fleets: [STACKED, STACKED] }), asP1);
    expect(view.ready).toEqual([true, true]);
    expect(view.waters[0]?.ships).toHaveLength(5);
    expect(view.waters[1]?.ships).toEqual([]);
    expect(view.legal).toEqual({ canPlace: false, canFire: false });
  });

  it('tells the opponent only that a fleet is ready, not where it lies', () => {
    const view = engine.getPublicView(placing({ fleets: [null, STACKED] }), asP1);
    expect(view.ready).toEqual([false, true]);
    expect(view.waters[1]).toEqual({
      shots: [],
      ships: [],
      sunk: [false, false, false, false, false],
    });
    expect(JSON.stringify(view)).not.toContain('"orientation"');
    expect(view.legal.canPlace).toBe(true);
  });

  it('shows the shots and the sunk ships of the enemy, never a ship still afloat', () => {
    // P1 has sunk P2's two-square ship (column 4) and hit the five-square one once.
    const state = firing({
      shots: [
        [
          { row: 0, col: 4 },
          { row: 1, col: 4 },
          { row: 0, col: 0 },
          { row: 9, col: 9 },
        ],
        [],
      ],
    });
    const view = engine.getPublicView(state, asP1);
    const enemy = view.waters[1];
    expect(enemy?.shots).toEqual([
      { row: 0, col: 4, hit: true },
      { row: 1, col: 4, hit: true },
      { row: 0, col: 0, hit: true },
      { row: 9, col: 9, hit: false },
    ]);
    expect(enemy?.ships).toEqual([
      { ship: 4, length: 2, row: 0, col: 4, orientation: 'V', sunk: true },
    ]);
    expect(enemy?.sunk).toEqual([false, false, false, false, true]);
    expect(view.scores).toEqual([3, 0]);
    expect(view.legal).toEqual({ canPlace: false, canFire: true });
  });

  it('shows a spectator only shots and sunk ships of both fleets', () => {
    const view = engine.getPublicView(firing(), { type: 'spectator' });
    expect(view.waters.map((waters) => waters.ships)).toEqual([[], []]);
    expect(view.legal).toEqual({ canPlace: false, canFire: false });
  });

  it('lets only the player whose turn it is fire', () => {
    expect(engine.getPublicView(firing(), { type: 'player', playerId: P2 }).legal.canFire).toBe(
      false,
    );
  });

  it('shows every ship once the match is over', () => {
    const state = firing({ phase: 'FINISHED', shots: [allButOne(), []], winnerPlayerIds: [P1] });
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(view.waters[0]?.ships).toHaveLength(5);
    expect(view.waters[1]?.ships.map((ship) => ship.sunk)).toEqual([true, true, true, true, false]);
  });

  it('does not share state objects with the view', () => {
    const state = firing({ shots: [[{ row: 9, col: 9 }], []] });
    const view = engine.getPublicView(state, asP1);
    expect(view.fleet).not.toBe(state.fleet);
    expect(view.playerIds).not.toBe(state.playerIds);
  });
});
