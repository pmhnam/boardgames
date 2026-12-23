import type { XepSoTile, XepSoView } from '@bgp/game-xep-so';
import { describe, expect, it } from 'vitest';
import {
  canMoveTo,
  moveTiles,
  sortRack,
  standing,
  startDraft,
  tableToSend,
  wildValues,
  type Draft,
} from './draft';

const MAX = 13;

/** "sun-7" is the first 7 of suns, "sun-7-2" the second, "wild" the first wild. */
function tile(spec: string): XepSoTile {
  const [suit, value, copy = '1'] = spec.split('-');
  if (suit === 'wild') return { id: `wild-${value ?? 1}`, suit: null, value: null };
  return { id: `${suit}-${value}-${copy}`, suit: suit as 'sun', value: Number(value) };
}
const tiles = (spec: string) => spec.split(' ').map(tile);
const idsOf = (spec: string) => new Set(tiles(spec).map((t) => t.id));

function draftOf(rack: string, table: string[], opened = true): Draft {
  return startDraft({
    table: table.map((set) => ({ kind: 'RUN', tiles: tiles(set) })),
    me: { rack: tiles(rack), opened },
  } as unknown as XepSoView);
}
const shown = (draft: Draft) => draft.sets.map((set) => set.tiles.map((t) => t.id).join(' '));
const spelled = (...sets: string[]) =>
  sets.map((set) =>
    tiles(set)
      .map((t) => t.id)
      .join(' '),
  );

describe('moving tiles', () => {
  it('puts them in reading order in the set they join', () => {
    const draft = moveTiles(
      draftOf('sun-3 leaf-1', ['sun-4 sun-5 sun-6']),
      idsOf('sun-3'),
      { set: 't0' },
      MAX,
    );
    expect(shown(draft)).toEqual(spelled('sun-3 sun-4 sun-5 sun-6'));
    expect(draft.rack).toEqual(tiles('leaf-1'));
  });

  it('starts a new set, and drops one left empty', () => {
    let draft = moveTiles(draftOf('sun-3 leaf-3', []), idsOf('sun-3'), 'new', MAX);
    draft = moveTiles(draft, idsOf('sun-3 leaf-3'), 'new', MAX);
    // The order in an unfinished set means nothing.
    expect(draft.sets.map((set) => set.tiles.length)).toEqual([2]);
    expect(draft.rack).toEqual([]);
  });

  it('splits a run broken in the middle', () => {
    const table = ['sun-1 sun-2 sun-3 sun-4 sun-5 sun-6 sun-7'];
    const draft = moveTiles(draftOf('leaf-4', table), idsOf('sun-4'), 'new', MAX);
    expect(shown(draft)).toEqual(spelled('sun-1 sun-2 sun-3', 'sun-5 sun-6 sun-7', 'sun-4'));
  });

  it('splits a run given a second copy of a number', () => {
    const table = ['sun-1 sun-2 sun-3 sun-4 sun-5'];
    const draft = moveTiles(draftOf('sun-3-2', table), idsOf('sun-3-2'), { set: 't0' }, MAX);
    expect(draft.sets.map((set) => set.tiles.map((t) => t.value))).toEqual([
      [1, 2, 3],
      [3, 4, 5],
    ]);
    expect(standing(draft, MAX).brokenKeys.size).toBe(0);
  });

  it('makes two sets of tiles laid together that read as two runs', () => {
    const rack = 'sun-1 sun-2 sun-3 sun-3-2 sun-4 sun-5';
    const draft = moveTiles(draftOf(rack, []), idsOf(rack), 'new', MAX);
    expect(draft.sets.map((set) => set.tiles.length)).toEqual([3, 3]);
    expect(standing(draft, MAX)).toMatchObject({ laid: 6, brokenKeys: new Set() });
  });

  it('gives back only tiles that came from the rack', () => {
    const start = draftOf('sun-7', ['sun-4 sun-5 sun-6']);
    expect(canMoveTo(start, idsOf('sun-6'), 'rack')).toBe(false);
    const laid = moveTiles(start, idsOf('sun-7'), { set: 't0' }, MAX);
    expect(canMoveTo(laid, idsOf('sun-7'), 'rack')).toBe(true);
    expect(canMoveTo(laid, idsOf('sun-7 sun-6'), 'rack')).toBe(false);
    const back = moveTiles(laid, idsOf('sun-7'), 'rack', MAX);
    expect(back.rack).toEqual(tiles('sun-7'));
    expect(shown(back)).toEqual(shown(start));
  });

  it('keeps off the table’s sets until the player has opened', () => {
    const start = draftOf('sun-7 leaf-7 wave-7', ['sun-4 sun-5 sun-6'], false);
    expect(canMoveTo(start, idsOf('sun-7'), { set: 't0' })).toBe(false);
    const own = moveTiles(start, idsOf('sun-7 leaf-7'), 'new', MAX);
    expect(canMoveTo(own, idsOf('wave-7'), { set: 'n0' })).toBe(true);
  });
});

describe('how a draft stands', () => {
  it('counts tiles laid, sets unfinished, and points towards opening', () => {
    let draft = draftOf('sun-7 leaf-7 wave-7 plum-1', ['sun-4 sun-5 sun-6'], false);
    expect(standing(draft, MAX)).toEqual({ laid: 0, brokenKeys: new Set(), openingPoints: 0 });
    draft = moveTiles(draft, idsOf('sun-7 leaf-7'), 'new', MAX);
    expect(standing(draft, MAX)).toMatchObject({ laid: 2, brokenKeys: new Set(['n0']) });
    draft = moveTiles(draft, idsOf('wave-7'), { set: 'n0' }, MAX);
    expect(standing(draft, MAX)).toEqual({ laid: 3, brokenKeys: new Set(), openingPoints: 21 });
    expect(tableToSend(draft)).toHaveLength(2);
  });

  it('knows what a wild stands for', () => {
    expect(wildValues(tiles('sun-4 wild sun-6'), MAX)).toEqual(new Map([['wild-1', 5]]));
    expect(wildValues(tiles('wild sun-9 leaf-9'), MAX)).toEqual(new Map([['wild-1', 9]]));
    expect(wildValues(tiles('wild sun-9'), MAX)).toEqual(new Map());
  });
});

describe('sortRack', () => {
  it('sorts by suit or by number, wilds last', () => {
    const rack = tiles('wild leaf-2 sun-9 sun-2 wild-2');
    expect(sortRack(rack, 'suit')).toEqual(tiles('sun-2 sun-9 leaf-2 wild wild-2'));
    expect(sortRack(rack, 'value')).toEqual(tiles('sun-2 leaf-2 sun-9 wild wild-2'));
  });
});
