import { describe, expect, it } from 'vitest';
import { RoomListeners } from './room-listeners.js';

describe('who listens to a room’s music', () => {
  it('names each person once, however many tabs they listen in', () => {
    const listeners = new RoomListeners();
    expect(listeners.add('r', 's1', 'ann', 'Ann').first).toBe(true);
    expect(listeners.add('r', 's2', 'ann', 'Ann').first).toBe(false);
    listeners.add('r', 's3', 'bo', 'Bo');
    expect(listeners.namesOf('r')).toEqual(['Ann', 'Bo']);
  });

  it('says when the last listener of a room goes', () => {
    const listeners = new RoomListeners();
    listeners.add('r', 's1', 'ann', 'Ann');
    listeners.add('r', 's2', 'bo', 'Bo');
    expect(listeners.remove('s1')).toBeNull();
    expect(listeners.remove('s2')).toBe('r');
    expect(listeners.has('r')).toBe(false);
    expect(listeners.remove('s2')).toBeNull();
  });

  it('moves a connection that listens to another room, emptying the one it left', () => {
    const listeners = new RoomListeners();
    listeners.add('a', 's1', 'ann', 'Ann');
    expect(listeners.add('b', 's1', 'ann', 'Ann')).toEqual({ first: true, emptied: 'a' });
    expect(listeners.roomOf('s1')).toBe('b');
    expect(listeners.namesOf('a')).toEqual([]);
  });

  it('stops counting people who left the room', () => {
    const listeners = new RoomListeners();
    listeners.add('r', 's1', 'ann', 'Ann');
    listeners.add('r', 's2', 'bo', 'Bo');
    listeners.add('other', 's3', 'cy', 'Cy');
    listeners.keepOnly('r', new Set(['bo']));
    expect(listeners.namesOf('r')).toEqual(['Bo']);
    expect(listeners.namesOf('other')).toEqual(['Cy']);
  });
});
