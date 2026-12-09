import { describe, expect, it } from 'vitest';
import { clockOffsetMs, msLeft } from './countdown';

describe('countdowns on the server clock', () => {
  it('measures how far ahead the server is', () => {
    const received = Date.parse('2026-01-01T00:00:00.000Z');
    expect(clockOffsetMs('2026-01-01T00:00:02.500Z', received)).toBe(2500);
    expect(clockOffsetMs(undefined, received)).toBe(0);
    expect(clockOffsetMs('not a time', received)).toBe(0);
  });

  it('counts down to a server time, stopping at zero', () => {
    const now = Date.parse('2026-01-01T00:00:00.000Z');
    expect(msLeft('2026-01-01T00:00:10.000Z', 0, now)).toBe(10_000);
    expect(msLeft('2026-01-01T00:00:10.000Z', 4000, now)).toBe(6000);
    expect(msLeft('2026-01-01T00:00:10.000Z', 0, now + 20_000)).toBe(0);
  });
});
