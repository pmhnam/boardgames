import { describe, expect, it } from 'vitest';
import { engine } from './fixtures/states.js';

describe('parseAction', () => {
  it('copies only the fields each action has', () => {
    expect(engine.parseAction({ type: 'TAKE_TASK', taskId: 't', extra: 1 })).toEqual({
      ok: true,
      action: { type: 'TAKE_TASK', taskId: 't' },
    });
    expect(engine.parseAction({ type: 'PLAY_CARD', cardId: 'c1', kind: 'HIGHEST' })).toEqual({
      ok: true,
      action: { type: 'PLAY_CARD', cardId: 'c1' },
    });
    // What a signal says about its card is never the player's to claim.
    expect(engine.parseAction({ type: 'SIGNAL', cardId: 'c1', kind: 'HIGHEST' })).toEqual({
      ok: true,
      action: { type: 'SIGNAL', cardId: 'c1' },
    });
  });

  it('rejects anything malformed', () => {
    for (const raw of [
      null,
      'PLAY_CARD',
      [],
      {},
      { type: 'DANCE' },
      { type: 'TAKE_TASK' },
      { type: 'TAKE_TASK', taskId: 3 },
      { type: 'PLAY_CARD' },
      { type: 'PLAY_CARD', cardId: null },
      { type: 'SIGNAL', cardId: ['c1'] },
    ]) {
      expect(engine.parseAction(raw)).toMatchObject({ ok: false });
    }
  });
});
