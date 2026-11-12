import { describe, expect, it } from 'vitest';
import { otherViewMode, parseViewMode } from './viewMode';

describe('how the table is drawn', () => {
  it('is in depth until the viewer chooses the flat table', () => {
    expect(parseViewMode(null)).toBe('3d');
    expect(parseViewMode('3d')).toBe('3d');
    expect(parseViewMode('something else')).toBe('3d');
  });

  it('keeps a chosen flat table', () => {
    expect(parseViewMode('2d')).toBe('2d');
  });

  it('switches to the other one', () => {
    expect(otherViewMode('3d')).toBe('2d');
    expect(otherViewMode('2d')).toBe('3d');
  });
});
