import { createSeededRandom } from '@bgp/game-core';
import { runMatch, seats, type ScriptedAction } from '@bgp/game-core/testing';
import { describe, expect, it } from 'vitest';
import { XepSoBot, type XepSoAction, type XepSoState } from '../src/index.js';
import { tileOf } from '../src/domain/tiles.js';
import { readSet } from '../src/rules/set.rules.js';
import { START, context, engine, newState } from './fixtures/states.js';

/** Plays a match by the normal bot, checking every state on the way. */
function played(seed: string, players: number) {
  let state: XepSoState = newState({ seed, players });
  const actions: ScriptedAction<XepSoAction>[] = [];
  const everything = tilesIn(state);
  while (engine.getGameStatus(state) === 'playing') {
    const playerId = state.activePlayerId;
    const action = XepSoBot.chooseAction({
      view: engine.getPublicView(state, { type: 'player', playerId }),
      playerId,
      level: 'normal',
      random: createSeededRandom(`${seed}:${actions.length}`),
    });
    actions.push({ playerId, action });
    const next = engine.applyAction(state, action, context(playerId));
    expect(tilesIn(next)).toEqual(everything);
    expect(next.table.every((set) => readSet(set.map(tileOf), next.rules.maxValue))).toBe(true);
    if (next.ending === null) expect(next.activePlayerId).not.toBe(playerId);
    state = next;
  }
  return { state, actions };
}

function tilesIn(state: XepSoState): string[] {
  return [
    ...state.pool,
    ...state.table.flat(),
    ...state.playerIds.flatMap((id) => state.racks[id] ?? []),
  ].sort();
}

describe('a whole Xếp Số match', { timeout: 60_000 }, () => {
  it('keeps every tile in play and every set valid, and ends with finite scores', () => {
    for (const [seed, players] of [
      ['m1', 2],
      ['m2', 4],
    ] as const) {
      const { state } = played(seed, players);
      const result = engine.getResult(state)!;
      expect(result.winnerPlayerIds.length).toBeGreaterThan(0);
      expect(Object.values(result.scores!).every(Number.isFinite)).toBe(true);
    }
  });

  it('replays to the same end without mutating a state', () => {
    const { state, actions } = played('replay', 3);
    const replayed = runMatch(engine, {
      seed: 'replay',
      players: seats(3),
      settings: { openingPoints: 30, turnSeconds: 120 },
      now: START,
      actions,
    });
    expect(replayed).toEqual(state);
  });
});
