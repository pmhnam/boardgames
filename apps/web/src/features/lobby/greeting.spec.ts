import { describe, expect, it } from 'vitest';
import { greetingKey } from './greeting';

describe('greetingKey', () => {
  it('follows the day round', () => {
    expect(greetingKey(5)).toBe('lobby.greeting.morning');
    expect(greetingKey(10)).toBe('lobby.greeting.morning');
    expect(greetingKey(11)).toBe('lobby.greeting.afternoon');
    expect(greetingKey(17)).toBe('lobby.greeting.afternoon');
    expect(greetingKey(18)).toBe('lobby.greeting.evening');
    expect(greetingKey(22)).toBe('lobby.greeting.evening');
  });

  it('is night from eleven until five, across midnight', () => {
    expect(greetingKey(23)).toBe('lobby.greeting.night');
    expect(greetingKey(0)).toBe('lobby.greeting.night');
    expect(greetingKey(4)).toBe('lobby.greeting.night');
  });
});
