import { describe, expect, it } from 'vitest';
import { CaroGame, CaroRuleCodes, type CaroAction } from '../src/index.js';
import { P1, P2, at, boardWithRow, context, stateFromBoard } from './fixtures/states.js';

const engine = CaroGame.engine;
const place = (row: number, col: number): CaroAction => ({
  type: 'PLACE_STONE',
  position: at(row, col),
});

describe('placing a stone', () => {
  const empty = stateFromBoard(boardWithRow(''));

  it('puts the stone down and passes the turn', () => {
    const next = engine.applyAction(empty, place(4, 4), context(P1));
    expect(next.cells[4 * 9 + 4]).toBe(P1);
    expect(next.turn).toEqual({ number: 2, activePlayerId: P2 });
    expect(next.lastMove).toEqual({ playerId: P1, position: at(4, 4) });
    expect(next.phase).toBe('PLAYING');
  });

  it('refuses an occupied cell', () => {
    const state = stateFromBoard(boardWithRow('....2'));
    expect(engine.validateAction(state, place(4, 4), context(P1))).toMatchObject({
      valid: false,
      code: CaroRuleCodes.CellOccupied,
    });
  });

  it.each([at(-1, 0), at(0, 9), at(9, 9)])('refuses a cell off the board (%j)', (position) => {
    expect(
      engine.validateAction(empty, { type: 'PLACE_STONE', position }, context(P1)),
    ).toMatchObject({ valid: false, code: CaroRuleCodes.InvalidPosition });
  });

  it('refuses a move out of turn', () => {
    expect(engine.validateAction(empty, place(0, 0), context(P2))).toMatchObject({
      valid: false,
      code: CaroRuleCodes.NotYourTurn,
    });
    expect(() => engine.applyAction(empty, place(0, 0), context(P2))).toThrow();
  });

  it('refuses moves once the game is over', () => {
    const over = stateFromBoard(boardWithRow(''), { phase: 'FINISHED', winnerPlayerIds: [P2] });
    expect(engine.validateAction(over, place(0, 0), context(P1))).toMatchObject({
      valid: false,
      code: CaroRuleCodes.GameNotPlaying,
    });
  });
});

describe('winning', () => {
  it.each([
    ['across', boardWithRow('.1111'), place(4, 5), [at(4, 1), at(4, 5)]],
    [
      'down',
      [
        '.........',
        '...1.....',
        '...1.....',
        '...1.....',
        '...1.....',
        ...boardWithRow('').slice(5),
      ],
      place(5, 3),
      [at(1, 3), at(5, 3)],
    ],
    [
      'diagonally',
      ['1........', '.1.......', '..1......', '...1.....', ...boardWithRow('').slice(4)],
      place(4, 4),
      [at(0, 0), at(4, 4)],
    ],
    [
      'on the other diagonal',
      ['........1', '.......1.', '......1..', '.....1...', ...boardWithRow('').slice(4)],
      place(4, 4),
      [at(0, 8), at(4, 4)],
    ],
  ] as const)('wins with five %s', (_name, rows, action, [first, last]) => {
    const next = engine.applyAction(stateFromBoard([...rows]), action, context(P1));
    expect(next.phase).toBe('FINISHED');
    expect(next.winnerPlayerIds).toEqual([P1]);
    expect(next.winningLine).toHaveLength(5);
    expect(next.winningLine?.[0]).toEqual(first);
    expect(next.winningLine?.[4]).toEqual(last);
    expect(engine.getCurrentPlayerIds(next)).toEqual([]);
    expect(engine.getResult(next)).toEqual({ winnerPlayerIds: [P1] });
  });

  it('does not win with four', () => {
    const next = engine.applyAction(stateFromBoard(boardWithRow('.111')), place(4, 4), context(P1));
    expect(next.phase).toBe('PLAYING');
  });

  it('does not join stones across a gap', () => {
    const next = engine.applyAction(
      stateFromBoard(boardWithRow('11.11.1')),
      place(4, 5),
      context(P1),
    );
    expect(next.phase).toBe('PLAYING');
  });

  it('still wins with more than five', () => {
    const next = engine.applyAction(
      stateFromBoard(boardWithRow('111.11')),
      place(4, 3),
      context(P1),
    );
    expect(next.winnerPlayerIds).toEqual([P1]);
    expect(next.winningLine).toHaveLength(6);
  });

  it('plays to the config: four in a row when winLength is 4', () => {
    const state = stateFromBoard(boardWithRow('.111'), { winLength: 4 });
    expect(engine.applyAction(state, place(4, 4), context(P1)).winnerPlayerIds).toEqual([P1]);
  });
});

describe('blocked-ends rule', () => {
  const blockedBoth = boardWithRow('2.11112');

  it('when on, five blocked by the opponent at both ends does not win', () => {
    const next = engine.applyAction(stateFromBoard(blockedBoth), place(4, 1), context(P1));
    expect(next.phase).toBe('PLAYING');
    expect(next.winningLine).toBeNull();
  });

  it('when off, the same five wins', () => {
    const state = stateFromBoard(blockedBoth, { blockedEndsRule: false });
    expect(engine.applyAction(state, place(4, 1), context(P1)).winnerPlayerIds).toEqual([P1]);
  });

  it('when on, five blocked at one end only wins', () => {
    const next = engine.applyAction(
      stateFromBoard(boardWithRow('2.1111.')),
      place(4, 1),
      context(P1),
    );
    expect(next.winnerPlayerIds).toEqual([P1]);
  });

  it('when on, the board edge does not count as a block', () => {
    const next = engine.applyAction(
      stateFromBoard(boardWithRow('.11112')),
      place(4, 0),
      context(P1),
    );
    expect(next.winnerPlayerIds).toEqual([P1]);
  });

  it('when on, six blocked at both ends does not win either', () => {
    const next = engine.applyAction(
      stateFromBoard(boardWithRow('2111.112')),
      place(4, 4),
      context(P1),
    );
    expect(next.phase).toBe('PLAYING');
  });

  it('a blocked five in one line still lets another line win', () => {
    // Placing at (4,1) closes a blocked five across and an open five down at once.
    const rows = boardWithRow('2.11112');
    rows[0] = '.1.......';
    rows[1] = '.1.......';
    rows[2] = '.1.......';
    rows[3] = '.1.......';
    const next = engine.applyAction(stateFromBoard(rows), place(4, 1), context(P1));
    expect(next.winnerPlayerIds).toEqual([P1]);
    expect(next.winningLine?.every((position) => position.col === 1)).toBe(true);
  });
});

describe('draw', () => {
  it('ends with no winner when the board fills up', () => {
    // A 9×9 board with no five anywhere, one cell left for P1.
    const rows: string[] = Array.from({ length: 9 }, (_, line) =>
      line % 2 === 0 ? '112211221' : '221122112',
    );
    rows[8] = '11221122.';
    const state = stateFromBoard(rows);
    const next = engine.applyAction(state, place(8, 8), context(P1));
    expect(next.phase).toBe('FINISHED');
    expect(next.winnerPlayerIds).toEqual([]);
    expect(engine.getResult(next)).toEqual({ winnerPlayerIds: [] });
  });
});

describe('resigning', () => {
  const resign: CaroAction = { type: 'RESIGN' };
  const midGame = stateFromBoard(boardWithRow('12'), { turn: { number: 3, activePlayerId: P1 } });

  it('ends the match with the other player as winner', () => {
    const next = engine.applyAction(midGame, resign, context(P1));
    expect(next.phase).toBe('FINISHED');
    expect(next.winnerPlayerIds).toEqual([P2]);
    expect(next.resignedPlayerId).toBe(P1);
    expect(next.winningLine).toBeNull();
    expect(next.cells).toEqual(midGame.cells);
    expect(engine.getGameStatus(next)).toBe('finished');
    expect(engine.getCurrentPlayerIds(next)).toEqual([]);
    expect(engine.getResult(next)?.winnerPlayerIds).toEqual([P2]);
  });

  it('is allowed out of turn', () => {
    const next = engine.applyAction(midGame, resign, context(P2));
    expect(next.winnerPlayerIds).toEqual([P1]);
    expect(next.resignedPlayerId).toBe(P2);
  });

  it('is refused once the match is over', () => {
    const over = engine.applyAction(midGame, resign, context(P1));
    const result = engine.validateAction(over, resign, context(P2));
    expect(result).toMatchObject({ valid: false, code: CaroRuleCodes.GameNotPlaying });
  });

  it('is refused to someone not seated', () => {
    const result = engine.validateAction(midGame, resign, context('p9'));
    expect(result).toMatchObject({ valid: false, code: CaroRuleCodes.NotYourTurn });
  });

  it('is offered in the view to both players while the match is on, never to a spectator', () => {
    const asPlayer = (playerId: string) =>
      engine.getPublicView(midGame, { type: 'player', playerId }).canResign;
    expect(asPlayer(P1)).toBe(true);
    expect(asPlayer(P2)).toBe(true);
    expect(engine.getPublicView(midGame, { type: 'spectator' }).canResign).toBe(false);

    const over = engine.applyAction(midGame, resign, context(P1));
    const view = engine.getPublicView(over, { type: 'player', playerId: P2 });
    expect(view.canResign).toBe(false);
    expect(view.resignedPlayerId).toBe(P1);
  });
});

describe('parseAction', () => {
  it('reads a resignation and nothing else on it', () => {
    expect(engine.parseAction({ type: 'RESIGN', winner: 'p1' })).toEqual({
      ok: true,
      action: { type: 'RESIGN' },
    });
  });

  it('copies only known fields', () => {
    expect(
      engine.parseAction({ type: 'PLACE_STONE', position: { row: 1, col: 2, x: 3 }, win: true }),
    ).toEqual({ ok: true, action: { type: 'PLACE_STONE', position: { row: 1, col: 2 } } });
  });

  it.each([
    null,
    {},
    { type: 'PASS' },
    { type: 'PLACE_STONE' },
    { type: 'PLACE_STONE', position: { row: 1.5, col: 0 } },
  ])('rejects %j', (raw) => {
    expect(engine.parseAction(raw).ok).toBe(false);
  });
});

describe('public view', () => {
  it('offers moves only to the player whose turn it is', () => {
    const state = stateFromBoard(boardWithRow('12'));
    expect(
      engine.getPublicView(state, { type: 'player', playerId: P1 }).legalPositions,
    ).toHaveLength(79);
    expect(engine.getPublicView(state, { type: 'player', playerId: P2 }).legalPositions).toEqual(
      [],
    );
    const spectator = engine.getPublicView(state, { type: 'spectator' });
    expect(spectator.legalPositions).toEqual([]);
    expect(spectator.blockedEndsRule).toBe(true);
    expect(spectator.startingPlayerId).toBe(P1);
  });
});
