import { describe, expect, it } from 'vitest';
import { readXepSoSet } from '../src/index.js';
import { ids, tiles } from './fixtures/states.js';

const read = (spec: string) => {
  const reading = readXepSoSet(tiles(spec), 13);
  return reading && [reading.kind, reading.points, reading.tiles.map((tile) => tile.id)];
};

describe('a run', () => {
  it('is three or more numbers of one suit in a row', () => {
    expect(read('s4 s5 s6')).toEqual(['RUN', 15, ids('s4 s5 s6')]);
    expect(read('s1 s2 s3 s4 s5 s6 s7 s8 s9 s10 s11 s12 s13')?.[1]).toBe(91);
  });

  it('is put in order when it is not', () => {
    expect(read('s6 s4 s5')).toEqual(['RUN', 15, ids('s4 s5 s6')]);
  });

  it.each([
    ['two tiles', 's4 s5'],
    ['a gap', 's4 s5 s7'],
    ['two suits', 's4 s5 l6'],
    ['the same number twice', 's4 s5 s5b s6'],
    ['round the corner', 's12 s13 s1'],
  ])('is not %s', (_, spec) => {
    expect(read(spec)).toBeNull();
  });

  it('takes a wild for the number where it lies', () => {
    expect(read('s4 * s6')).toEqual(['RUN', 15, ids('s4 * s6')]);
    expect(read('* s5 s6')).toEqual(['RUN', 15, ids('* s5 s6')]);
    expect(read('s5 s6 *')).toEqual(['RUN', 18, ids('s5 s6 *')]);
  });

  it('puts a wild in the gap, else on the high end, else on the low end', () => {
    expect(read('s6 s4 *')).toEqual(['RUN', 15, ids('s4 * s6')]);
    expect(read('s6 * s5')).toEqual(['RUN', 18, ids('s5 s6 *')]);
    expect(read('s12 s13 *')).toEqual(['RUN', 36, ids('* s12 s13')]);
    expect(read('s4 s7 * *b')).toEqual(['RUN', 22, ids('s4 * *b s7')]);
  });
});

describe('a group', () => {
  it('is three or four suits of one number', () => {
    expect(read('s7 l7 w7')?.slice(0, 2)).toEqual(['GROUP', 21]);
    expect(read('s7 l7 w7 p7')?.slice(0, 2)).toEqual(['GROUP', 28]);
  });

  it('takes wilds for the suits it lacks', () => {
    expect(read('s7 l7 *')?.slice(0, 2)).toEqual(['GROUP', 21]);
  });

  it.each([
    ['two tiles', 's7 l7'],
    ['a suit twice', 's7 s7b l7'],
    ['two numbers', 's7 l7 w8'],
    ['five tiles', 's7 l7 w7 p7 *'],
  ])('is not %s', (_, spec) => {
    expect(read(spec)).toBeNull();
  });
});

describe('a set that reads both ways', () => {
  it('is whichever is worth more', () => {
    expect(read('s5 * *b')?.slice(0, 2)).toEqual(['RUN', 18]);
    expect(read('* *b s13')?.slice(0, 2)).toEqual(['GROUP', 39]);
  });
});
