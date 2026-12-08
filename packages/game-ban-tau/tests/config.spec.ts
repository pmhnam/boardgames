import { runMatch, seats } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import {
  BanTauGame,
  DEFAULT_BAN_TAU_CONFIG,
  parseBanTauSettings,
  type BanTauAction,
} from '../src/index.js';

const engine = BanTauGame.engine;

describe('config', () => {
  it('accepts the default', () => {
    expect(engine.parseConfig(DEFAULT_BAN_TAU_CONFIG)).toEqual({
      ok: true,
      config: DEFAULT_BAN_TAU_CONFIG,
    });
  });

  it.each([
    ['not an object', 'x'],
    ['a board too small', { boardSize: 5, fleet: [2] }],
    ['a board too large', { boardSize: 16, fleet: [2] }],
    ['a board size that is not whole', { boardSize: 8.5, fleet: [2] }],
    ['no fleet', { boardSize: 10 }],
    ['an empty fleet', { boardSize: 10, fleet: [] }],
    ['too many ships', { boardSize: 10, fleet: Array.from({ length: 11 }, () => 1) }],
    ['a ship of no length', { boardSize: 10, fleet: [0] }],
    ['a ship longer than the board', { boardSize: 6, fleet: [7] }],
    ['a ship of no number', { boardSize: 10, fleet: ['5'] }],
    ['a fleet that does not fit', { boardSize: 6, fleet: [6, 6, 6, 6, 6, 6, 6] }],
  ])('rejects %s', (_, raw) => {
    expect(engine.parseConfig(raw).ok).toBe(false);
  });

  it('copies only the fields it knows', () => {
    const parsed = engine.parseConfig({ boardSize: 8, fleet: [3, 2], extra: true });
    expect(parsed).toEqual({ ok: true, config: { boardSize: 8, fleet: [3, 2] } });
  });

  it('plays a match by a config that is not the default', () => {
    const config = { boardSize: 6, fleet: [3, 2] };
    const actions: { playerId: string; action: BanTauAction }[] = [
      {
        playerId: 'p1',
        action: {
          type: 'PLACE_FLEET',
          ships: [
            { row: 5, col: 3, orientation: 'H' },
            { row: 0, col: 5, orientation: 'V' },
          ],
        },
      },
      {
        playerId: 'p2',
        action: {
          type: 'PLACE_FLEET',
          ships: [
            { row: 0, col: 0, orientation: 'H' },
            { row: 1, col: 0, orientation: 'H' },
          ],
        },
      },
    ];
    const start = runMatch(engine, { seed: 's', players: seats(2), actions, config });
    expect(start.boardSize).toBe(6);
    // A ship off a 6×6 board is refused even though it would fit on the default board.
    const off = engine.validateAction(
      { ...start, phase: 'PLACING', fleets: [null, null] },
      {
        type: 'PLACE_FLEET',
        ships: [
          { row: 0, col: 4, orientation: 'H' },
          { row: 1, col: 0, orientation: 'H' },
        ],
      },
      { actorPlayerId: 'p1', requestId: 'r', now: '' },
    );
    expect(off.valid).toBe(false);

    const shooter = start.startingPlayerId;
    const targets =
      shooter === 'p1'
        ? [
            [0, 0],
            [0, 1],
            [0, 2],
            [1, 0],
            [1, 1],
          ]
        : [
            [5, 3],
            [5, 4],
            [5, 5],
            [0, 5],
            [1, 5],
          ];
    const end = runMatch(engine, {
      seed: 's',
      players: seats(2),
      config,
      actions: [
        ...actions,
        ...targets.map(([row, col]) => ({
          playerId: shooter,
          action: { type: 'FIRE' as const, row: row as number, col: col as number },
        })),
      ],
    });
    expect(end.phase).toBe('FINISHED');
    expect(engine.getResult(end)?.scores?.[shooter]).toBe(5);
  });
});

describe('settings', () => {
  it('defaults to a hit shooting again', () => {
    expect(parseBanTauSettings(undefined)).toEqual({
      ok: true,
      settings: { hitShootsAgain: true },
    });
    expect(parseBanTauSettings({})).toEqual({ ok: true, settings: { hitShootsAgain: true } });
  });

  it('takes a host choice and rejects anything else', () => {
    expect(parseBanTauSettings({ hitShootsAgain: false })).toEqual({
      ok: true,
      settings: { hitShootsAgain: false },
    });
    expect(parseBanTauSettings({ hitShootsAgain: 'no' }).ok).toBe(false);
    expect(parseBanTauSettings(3).ok).toBe(false);
  });
});
