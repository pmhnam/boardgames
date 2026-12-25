import type { XepSoTile, XepSoView } from '@bgp/game-xep-so';
import { describe, expect, it } from 'vitest';
import { moveTiles, startDraft, type Draft } from './draft';
import { arrangeRack, parseRackOrder, placeAt, sortRack, type RackOrder } from './rack-order';

/** "sun-7" is a 7 of suns, "wild" the first wild. */
function tile(id: string): XepSoTile {
  const [suit, value] = id.split('-');
  if (suit === 'wild') return { id, suit: null, value: null };
  return { id, suit: suit as 'sun', value: Number(value) };
}
const tiles = (ids: string) => ids.split(' ').map(tile);
const idsOf = (ids: string) => new Set(ids.split(' '));

function draftOf(rack: string): Draft {
  return startDraft({ table: [], me: { rack: tiles(rack), opened: true } } as unknown as XepSoView);
}
const shown = (draft: Draft, order: RackOrder) =>
  sortRack(draft.rack, order)
    .map((t) => t.id)
    .join(' ');

describe('sortRack', () => {
  it('sorts by suit or by number, wilds last', () => {
    const rack = tiles('wild leaf-2 sun-9 sun-2 wild-2');
    expect(sortRack(rack, 'suit')).toEqual(tiles('sun-2 sun-9 leaf-2 wild wild-2'));
    expect(sortRack(rack, 'value')).toEqual(tiles('sun-2 leaf-2 sun-9 wild wild-2'));
  });

  it('follows the player’s own order, with tiles drawn since at the end', () => {
    const rack = tiles('sun-1 leaf-2 wave-3 plum-4');
    const order = ['wave-3', 'gone-9', 'sun-1'];
    expect(sortRack(rack, order)).toEqual(tiles('wave-3 sun-1 leaf-2 plum-4'));
  });
});

describe('arrangeRack', () => {
  const draft = draftOf('sun-1 sun-2 sun-3 sun-4 sun-5');

  it('puts a tile at the place it is dropped, either way along the rack', () => {
    expect(shown(draft, arrangeRack(draft, 'suit', idsOf('sun-2'), 3))).toBe(
      'sun-1 sun-3 sun-4 sun-2 sun-5',
    );
    expect(shown(draft, arrangeRack(draft, 'suit', idsOf('sun-5'), 0))).toBe(
      'sun-5 sun-1 sun-2 sun-3 sun-4',
    );
  });

  it('takes a place past the last tile as the end', () => {
    expect(shown(draft, arrangeRack(draft, 'suit', idsOf('sun-1'), 17))).toBe(
      'sun-2 sun-3 sun-4 sun-5 sun-1',
    );
  });

  it('keeps tiles moved together side by side, in their order, around the place', () => {
    const order = arrangeRack(draft, 'suit', idsOf('sun-5 sun-1 sun-3'), 2);
    expect(shown(draft, order)).toBe('sun-2 sun-1 sun-3 sun-5 sun-4');
    expect(shown(draft, arrangeRack(draft, 'suit', idsOf('sun-4 sun-5'), 0))).toBe(
      'sun-4 sun-5 sun-1 sun-2 sun-3',
    );
  });

  it('builds on an order already made by hand', () => {
    const once = arrangeRack(draft, 'suit', idsOf('sun-5'), 0);
    expect(shown(draft, arrangeRack(draft, once, idsOf('sun-1'), 4))).toBe(
      'sun-5 sun-2 sun-3 sun-4 sun-1',
    );
  });

  it('leaves the order alone when a tile is put back where it was', () => {
    expect(arrangeRack(draft, 'suit', idsOf('sun-2'), 1)).toBe('suit');
    const own = arrangeRack(draft, 'suit', idsOf('sun-5'), 0);
    expect(arrangeRack(draft, own, idsOf('sun-5'), 0)).toBe(own);
  });

  it('counts only tiles still on the rack, and keeps a place for those laid', () => {
    const laid = moveTiles(draft, idsOf('sun-2'), 'new', 13);
    // On the rack now: 1 3 4 5. The 5 goes to its second place.
    const order = arrangeRack(laid, 'suit', idsOf('sun-5'), 1);
    expect(shown(laid, order)).toBe('sun-1 sun-5 sun-3 sun-4');
    expect(shown(draft, order)).toBe('sun-1 sun-2 sun-5 sun-3 sun-4');
  });

  it('gives a tile coming back from the table the place it is dropped at', () => {
    const laid = moveTiles(draft, idsOf('sun-2'), 'new', 13);
    const order = arrangeRack(laid, 'suit', idsOf('sun-2'), 4);
    const back = moveTiles(laid, idsOf('sun-2'), 'rack', 13);
    expect(shown(back, order)).toBe('sun-1 sun-3 sun-4 sun-5 sun-2');
  });
});

describe('placeAt', () => {
  // Three tiles to a tier, two tiers.
  const at = (x: number, y: number) => placeAt([20, 60, 100], [30, 80], x, y);

  it('counts along the first tier, then the next', () => {
    expect(at(22, 28)).toBe(0);
    expect(at(95, 40)).toBe(2);
    expect(at(18, 70)).toBe(3);
    expect(at(61, 99)).toBe(4);
  });

  it('takes the nearest place from outside the tiles', () => {
    expect(at(-50, -50)).toBe(0);
    expect(at(500, 500)).toBe(5);
  });

  it('is the first place of an empty rack', () => {
    expect(placeAt([], [], 40, 40)).toBe(0);
  });
});

describe('parseRackOrder', () => {
  const stored = (order: unknown) => JSON.stringify({ matchId: 'm1', order });

  it('brings back what was kept for this match', () => {
    expect(parseRackOrder(stored('value'), 'm1')).toBe('value');
    expect(parseRackOrder(stored(['sun-2', 'sun-1']), 'm1')).toEqual(['sun-2', 'sun-1']);
  });

  it('sorts by suit for another match, or when nothing usable is kept', () => {
    expect(parseRackOrder(stored(['sun-2']), 'm2')).toBe('suit');
    expect(parseRackOrder(null, 'm1')).toBe('suit');
    expect(parseRackOrder('{oops', 'm1')).toBe('suit');
    expect(parseRackOrder(stored([1, 2]), 'm1')).toBe('suit');
    expect(parseRackOrder(stored('colour'), 'm1')).toBe('suit');
  });
});
