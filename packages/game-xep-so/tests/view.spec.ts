import { describe, expect, it } from 'vitest';
import { P1, P2, act, engine, ids, play, stateWith } from './fixtures/states.js';

const SPECTATOR = { type: 'spectator' } as const;
const asPlayer = (playerId: string) => ({ type: 'player', playerId }) as const;

describe('the Xếp Số view', () => {
  const state = stateWith({
    racks: ['l5 s7', 'w9 w10 p13'],
    table: ['s4 s5 s6', 'l8 w8 p8'],
    pool: 'p1 p2',
  });

  it('shows the table, the counts, and the viewer’s own rack', () => {
    const view = engine.getPublicView(state, asPlayer(P1));
    expect(view.table.map((set) => set.kind)).toEqual(['RUN', 'GROUP']);
    expect(view.table[0]?.tiles[0]).toEqual({ id: 'sun-4-1', suit: 'sun', value: 4 });
    expect(view.poolCount).toBe(2);
    expect(view.players.map((player) => player.tileCount)).toEqual([2, 3]);
    expect(view.me?.rack.map((tile) => tile.id)).toEqual(ids('l5 s7'));
    expect(view.legal).toEqual({ play: true, draw: true, pass: false });
  });

  it('hides the other racks and the pool from everyone', () => {
    const mine = JSON.stringify(engine.getPublicView(state, asPlayer(P1)));
    for (const id of ids('w9 w10 p13 p1 p2')) expect(mine).not.toContain(id);
    const watching = engine.getPublicView(state, SPECTATOR);
    expect(watching.me).toBeNull();
    expect(watching.legal).toEqual({ play: false, draw: false, pass: false });
    for (const id of ids('l5 s7 w9 w10 p13 p1 p2')) {
      expect(JSON.stringify(watching)).not.toContain(id);
    }
  });

  it('names a drawn tile to the player who drew it only', () => {
    const next = act(state, P1, { type: 'DRAW' });
    expect(engine.getPublicView(next, asPlayer(P1)).lastMove).toMatchObject({
      type: 'DRAW',
      drawnTileId: 'plum-2-1',
    });
    for (const viewer of [asPlayer(P2), SPECTATOR]) {
      const view = engine.getPublicView(next, viewer);
      expect(view.lastMove).toMatchObject({ type: 'DRAW', playerId: P1, drawnTileId: null });
      expect(JSON.stringify(view)).not.toContain('plum-2-1');
    }
  });

  it('offers a pass only with the pool empty', () => {
    const empty = stateWith({ racks: ['l5', 'w9'], pool: '' });
    expect(engine.getPublicView(empty, asPlayer(P1)).legal).toEqual({
      play: true,
      draw: false,
      pass: true,
    });
  });

  it('turns every rack up when it is over', () => {
    const last = stateWith({ racks: ['s7', 'w9 p13'], table: ['s4 s5 s6'] });
    const view = engine.getPublicView(act(last, P1, play('s4 s5 s6 s7')), SPECTATOR);
    expect(view.phase).toBe('FINISHED');
    expect(view.winnerIds).toEqual([P1]);
    expect(view.players[1]?.final).toMatchObject({ rackPoints: 22, score: -22 });
    expect(view.players[1]?.final?.rack.map((tile) => tile.id)).toEqual(ids('w9 p13'));
  });
});
