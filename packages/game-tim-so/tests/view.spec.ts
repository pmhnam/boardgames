import { describe, expect, it } from 'vitest';
import { claimInOrder, engine, newState, P1, P2 } from './fixtures/states.js';

describe('getPublicView', () => {
  it('shows the sheet and the scores but not the seed', () => {
    const state = newState({ seed: 'secret-seed' });
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(Object.keys(view).sort()).toEqual(
      [
        'cells',
        'columns',
        'id',
        'lastClaim',
        'next',
        'owners',
        'phase',
        'playerIds',
        'scores',
        'winnerPlayerIds',
      ].sort(),
    );
    expect(JSON.stringify(view)).not.toContain('secret-seed');
    expect(view.cells).toEqual(state.cells);
    expect(view.next).toBe(1);
    expect(view.phase).toBe('PLAYING');
    expect(view.scores).toEqual({ [P1]: 0, [P2]: 0 });
  });

  it('is the same for every viewer', () => {
    const state = claimInOrder(newState(), [P1, P2, P2]);
    const spectator = engine.getPublicView(state, { type: 'spectator' });
    expect(engine.getPublicView(state, { type: 'player', playerId: P1 })).toEqual(spectator);
    expect(engine.getPublicView(state, { type: 'player', playerId: P2 })).toEqual(spectator);
    expect(spectator.scores).toEqual({ [P1]: 1, [P2]: 2 });
  });

  it('names the winners once the sheet is done', () => {
    const state = claimInOrder(newState({ count: 4 }), [P1, P2, P2, P2]);
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(view.phase).toBe('FINISHED');
    expect(view.next).toBeNull();
    expect(view.winnerPlayerIds).toEqual([P2]);
  });

  it('is a copy, not the state itself', () => {
    const state = claimInOrder(newState(), [P1]);
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(view.cells).not.toBe(state.cells);
    expect(view.owners).not.toBe(state.owners);
    expect(view.playerIds).not.toBe(state.playerIds);
    expect(view.lastClaim).not.toBe(state.lastClaim);
  });
});
