import { BOT_LEVELS, createSeededRandom, type BotLevel } from '@bgp/game-core';
import { playBotMatch } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { BanTauBot, BanTauGame, checkFleet, type BanTauState } from '../src/index.js';
import { FLEET, firing, P1, P2, placing } from './fixtures/states.js';

const engine = BanTauGame.engine;
const seeds = Array.from({ length: 6 }, (_, index) => `seed-${index}`);

function choose(state: BanTauState, playerId: string, level: BotLevel) {
  const view = engine.getPublicView(state, { type: 'player', playerId });
  return BanTauBot.chooseAction({ view, playerId, level, random: createSeededRandom('r') });
}

/** How often `level` wins against `opponent`, playing each seed from both seats. */
function winRate(level: BotLevel, opponent: BotLevel): number {
  let wins = 0;
  let games = 0;
  for (const seed of seeds) {
    for (const levels of [
      [level, opponent],
      [opponent, level],
    ] as BotLevel[][]) {
      const { state } = playBotMatch(engine, BanTauBot, { seed, levels });
      const me = levels[0] === level ? P1 : P2;
      games += 1;
      if (state.winnerPlayerIds[0] === me) wins += 1;
    }
  }
  return wins / games;
}

describe('Bắn Tàu bot', { timeout: 60_000 }, () => {
  it.each(BOT_LEVELS)('%s only plays legal moves and finishes the game', (level) => {
    for (const seed of seeds.slice(0, 2)) {
      const { state } = playBotMatch(engine, BanTauBot, { seed, levels: [level, level] });
      expect(engine.getGameStatus(state)).toBe('finished');
    }
  });

  it('plays a one-shot-a-turn match too', () => {
    const { state } = playBotMatch(engine, BanTauBot, {
      seed: 's',
      levels: ['hard', 'normal'],
      settings: { hitShootsAgain: false },
    });
    expect(engine.getGameStatus(state)).toBe('finished');
  });

  it('hides a legal fleet', () => {
    const action = choose(placing(), P1, 'hard');
    expect(action.type).toBe('PLACE_FLEET');
    if (action.type === 'PLACE_FLEET')
      expect(checkFleet(action.ships, FLEET, 10)).toEqual({ ok: true });
  });

  it('is deterministic for the same view and seed', () => {
    const state = firing({
      shots: [
        [
          { row: 0, col: 0 },
          { row: 5, col: 5 },
        ],
        [],
      ],
    });
    for (const level of BOT_LEVELS) {
      expect(choose(state, P1, level)).toEqual(choose(state, P1, level));
    }
  });

  it('refuses to act when it has nothing to do', () => {
    expect(() => choose(firing(), P2, 'easy')).toThrow();
  });

  it.each(['normal', 'hard'] as const)('%s carries on along a line of hits', (level) => {
    // Two hits along P2's five-square ship in row 2, with a miss above and below each.
    const fleets = [
      firing().fleets[0] ?? null,
      [
        { row: 2, col: 5, orientation: 'H' as const },
        { row: 6, col: 0, orientation: 'H' as const },
        { row: 7, col: 0, orientation: 'H' as const },
        { row: 8, col: 0, orientation: 'H' as const },
        { row: 9, col: 0, orientation: 'H' as const },
      ],
    ];
    const shots = [
      [2, 6],
      [2, 7],
      [1, 6],
      [3, 6],
      [1, 7],
      [3, 7],
    ].map(([row, col]) => ({
      row: row as number,
      col: col as number,
    }));
    const state = firing({ fleets, shots: [shots, []] });
    const action = choose(state, P1, level);
    expect([
      { type: 'FIRE', row: 2, col: 5 },
      { type: 'FIRE', row: 2, col: 8 },
    ]).toContainEqual(action);
  });

  it('hard beats easy most of the time', () => {
    expect(winRate('hard', 'easy')).toBeGreaterThan(0.7);
  });

  it('normal beats easy most of the time', () => {
    expect(winRate('normal', 'easy')).toBeGreaterThan(0.6);
  });
});
