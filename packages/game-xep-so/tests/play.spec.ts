import { describe, expect, it } from 'vitest';
import { P1, P2, act, ids, play, refusal, stateWith } from './fixtures/states.js';

describe('opening', () => {
  const state = stateWith({
    racks: ['s10 s11 s12 l1 l2 l3 w4 *', 'p1'],
    table: ['p4 p5 p6'],
    opened: [],
  });

  it('takes sets from the rack worth enough together', () => {
    const next = act(state, P1, play('p4 p5 p6', 's10 s11 s12'));
    expect(next.openedIds).toEqual([P1]);
    expect(next.racks[P1]).toEqual(ids('l1 l2 l3 w4 *'));
    expect(next.table).toEqual([ids('p4 p5 p6'), ids('s10 s11 s12')]);
    expect(next.lastMove).toEqual({ type: 'PLAY', playerId: P1, tileIds: ids('s10 s11 s12') });
  });

  it('refuses sets worth too little', () => {
    expect(refusal(state, P1, play('p4 p5 p6', 'l1 l2 l3'))).toBe('OPENING_TOO_LOW');
  });

  it('counts a wild as the number it stands for', () => {
    const low = stateWith({ racks: ['l8 l9 * s1', 'p1'], opened: [], openingPoints: 27 });
    expect(refusal(low, P1, play('l8 l9 *'))).toBeNull(); // 8 + 9 + 10
    expect(refusal(low, P1, play('* l8 l9'))).toBe('OPENING_TOO_LOW'); // 7 + 8 + 9
  });

  it('cannot use the tiles on the table, even alongside enough of its own', () => {
    const holding = stateWith({
      racks: ['s10 s11 s12 p7', 'p1'],
      table: ['p4 p5 p6'],
      opened: [],
    });
    expect(refusal(holding, P1, play('p4 p5 p6 p7', 's10 s11 s12'))).toBe('OPENING_TOUCHES_TABLE');
  });

  it('may be worth anything when the room asks for nothing', () => {
    const free = stateWith({ racks: ['l1 l2 l3 s9', 'p1'], opened: [], openingPoints: 0 });
    expect(refusal(free, P1, play('l1 l2 l3'))).toBeNull();
  });
});

describe('playing once opened', () => {
  it('adds a tile to a set on the table', () => {
    const state = stateWith({ racks: ['s7 l1', 'p1'], table: ['s4 s5 s6'] });
    expect(act(state, P1, play('s4 s5 s6 s7')).table).toEqual([ids('s4 s5 s6 s7')]);
  });

  it('may rearrange the whole table', () => {
    const state = stateWith({ racks: ['w6 l1', 'p1'], table: ['s4 s5 s6 s7', 'l6 l7 l8 l9'] });
    // A 6 off each run, joined by the one from the rack.
    const refused = play('s4 s5', 's7', 's6 l6 w6', 'l7 l8 l9');
    expect(refusal(state, P1, refused)).toBe('INVALID_SET');

    const longer = stateWith({
      racks: ['w6 l1', 'p1'],
      table: ['s3 s4 s5 s6', 'l6 l7 l8 l9'],
    });
    const next = act(longer, P1, play('s3 s4 s5', 's6 l6 w6', 'l7 l8 l9'));
    expect(next.table).toEqual([ids('s3 s4 s5'), ids('s6 l6 w6'), ids('l7 l8 l9')]);
    expect(next.lastMove).toMatchObject({ tileIds: ids('w6') });
  });

  it('can free a wild by putting its number in, as long as the wild stays down', () => {
    const state = stateWith({ racks: ['s5 l9 l10 p2', 'p1'], table: ['s4 * s6'] });
    expect(refusal(state, P1, play('s4 s5 s6', 'l9 l10 *'))).toBeNull();
    expect(refusal(state, P1, play('s4 s5 s6'))).toBe('TABLE_TILE_MISSING');
  });

  it('keeps each set in reading order however it was sent', () => {
    const state = stateWith({ racks: ['s7 l1', 'p1'], table: ['s4 s5 s6'] });
    expect(act(state, P1, play('s7 s4 s6 s5')).table).toEqual([ids('s4 s5 s6 s7')]);
  });

  it.each([
    ['a tile from another rack', play('s4 s5 s6', 'p1 p2 p3'), 'UNKNOWN_TILE'],
    ['a tile still in the pool', play('s4 s5 s6 s7'), 'UNKNOWN_TILE'],
    ['a tile that does not exist', { type: 'PLAY', table: [['moon-1-1']] }, 'UNKNOWN_TILE'],
    ['one tile in two places', play('s4 s5 s6', 'l1 l2 l3', 'l1 l2 l3'), 'DUPLICATE_TILE'],
    ['the table with a tile gone', play('l1 l2 l3'), 'TABLE_TILE_MISSING'],
    ['the table as it was', play('s4 s5 s6'), 'NOTHING_PLAYED'],
    ['a pair', play('s4 s5 s6', 'l1 l2'), 'INVALID_SET'],
    ['an empty set', { type: 'PLAY', table: [...play2(), []] }, 'INVALID_SET'],
  ] as const)('refuses %s', (_, action, code) => {
    const state = stateWith({ racks: ['l1 l2 l3 w9', 'p1 p2 p3'], table: ['s4 s5 s6'] });
    expect(refusal(state, P1, action as never)).toBe(code);
  });
});

function play2(): string[][] {
  return [ids('s4 s5 s6'), ids('l1 l2 l3')];
}

describe('whose turn it is', () => {
  it('refuses everyone but the active player', () => {
    const state = stateWith({ racks: ['l1', 's7'], table: ['s4 s5 s6'] });
    expect(refusal(state, P2, play('s4 s5 s6 s7'))).toBe('NOT_YOUR_TURN');
    expect(refusal(state, P2, { type: 'DRAW' })).toBe('NOT_YOUR_TURN');
    expect(refusal(state, 'stranger', { type: 'DRAW' })).toBe('NOT_YOUR_TURN');
  });

  it('passes on round the table after a play', () => {
    const state = stateWith({ racks: ['s7 l1', 'p1', 'p2'], table: ['s4 s5 s6'] });
    const next = act(state, P1, play('s4 s5 s6 s7'));
    expect(next.activePlayerId).toBe(P2);
    expect(next.turnNumber).toBe(state.turnNumber + 1);
  });
});
