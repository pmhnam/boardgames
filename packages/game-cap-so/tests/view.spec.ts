import { describe, expect, it } from 'vitest';
import { seats } from '@bgp/game-core/testing';
import { CapSoGame } from '../src/index.js';
import { P1, P2, stateFromRows } from './fixtures/states.js';

const engine = CapSoGame.engine;

describe('getPublicView', () => {
  it('shows the board and scores but not the seed or a list of pairs', () => {
    const state = engine.createInitialState({
      gameId: 'g',
      players: seats(2),
      seed: 'secret-seed',
      config: engine.defaultConfig,
      settings: { adds: 5 },
    });
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(Object.keys(view).sort()).toEqual(
      [
        'activePlayerId',
        'addsLeft',
        'canAdd',
        'cells',
        'columns',
        'id',
        'lastMove',
        'moveCount',
        'mustAdd',
        'phase',
        'playerIds',
        'scores',
        'winnerPlayerIds',
      ].sort(),
    );
    expect(JSON.stringify(view)).not.toContain('secret-seed');
    expect(view.cells).toEqual(state.cells);
  });

  it('lets only the player to move add, while adds are left', () => {
    const state = stateFromRows(['1919'], { addsLeft: 1 });
    expect(engine.getPublicView(state, { type: 'player', playerId: P1 }).canAdd).toBe(true);
    expect(engine.getPublicView(state, { type: 'player', playerId: P2 }).canAdd).toBe(false);
    expect(engine.getPublicView(state, { type: 'spectator' }).canAdd).toBe(false);
    const none = stateFromRows(['1919'], { addsLeft: 0 });
    expect(engine.getPublicView(none, { type: 'player', playerId: P1 }).canAdd).toBe(false);
  });

  it('says when nothing pairs and an add is due', () => {
    expect(engine.getPublicView(stateFromRows(['1234']), { type: 'spectator' }).mustAdd).toBe(true);
    expect(engine.getPublicView(stateFromRows(['1919']), { type: 'spectator' }).mustAdd).toBe(
      false,
    );
  });

  it('is a copy, not the state itself', () => {
    const state = stateFromRows(['1919']);
    const view = engine.getPublicView(state, { type: 'spectator' });
    expect(view.cells).not.toBe(state.cells);
    expect(view.scores).not.toBe(state.scores);
  });
});
