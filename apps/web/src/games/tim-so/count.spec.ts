import { DEFAULT_TIM_SO_CONFIG } from '@bgp/game-tim-so';
import { describe, expect, it } from 'vitest';
import { typedCount } from './count';

describe('typedCount', () => {
  it('reads a whole count from 1 to 100', () => {
    expect(typedCount(DEFAULT_TIM_SO_CONFIG, '1')).toBe(1);
    expect(typedCount(DEFAULT_TIM_SO_CONFIG, ' 37 ')).toBe(37);
    expect(typedCount(DEFAULT_TIM_SO_CONFIG, '100')).toBe(100);
  });

  it('gives nothing for an empty box, zero, too many, a fraction or a sign', () => {
    for (const typed of ['', '0', '101', '12.5', '-3', '1e2', 'abc']) {
      expect(typedCount(DEFAULT_TIM_SO_CONFIG, typed)).toBeNull();
    }
  });
});
