import type { CapSoView } from '@bgp/game-cap-so';
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { isBoardKey, moveFocus } from '../shared/gridFocus';
import { addedRowIndex, onStraightLine, rowCol } from './board-geometry';
import { seatClass } from './Scoreboard';
import type { CapSoText } from './text';

/** How far apart the rows of an add come in. */
const ROW_STAGGER_MS = 90;

interface BoardProps {
  view: CapSoView;
  text: CapSoText;
  canPick: boolean;
  selected: number | null;
  /** The two numbers of a pair just refused, shaken; `key` restarts the shake for a repeat. */
  refused: { a: number; b: number; key: number } | null;
  onPick(index: number): void;
  onCancel(): void;
}

/** The squared paper: row numbers down the side, the numbers, and a stroke through the last pair. */
export function Board({ view, text, canPick, selected, refused, onPick, onCancel }: BoardProps) {
  const { cells, columns, lastMove } = view;
  const rows = Math.ceil(cells.length / columns);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const tabStop = Math.min(focusIndex, cells.length - 1);

  // After an add, bring the new numbers into sight.
  useEffect(() => {
    if (lastMove?.kind === 'ADD')
      cellRefs.current[lastMove.from]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [lastMove]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      if (selected !== null) {
        event.preventDefault();
        onCancel();
      }
      return;
    }
    if (!isBoardKey(event.key)) return;
    event.preventDefault();
    const next = moveFocus(tabStop, event.key, columns, cells.length);
    setFocusIndex(next);
    cellRefs.current[next]?.focus();
  }

  const pairLine =
    lastMove?.kind === 'PAIR' && onStraightLine(lastMove.a, lastMove.b, columns)
      ? { from: rowCol(lastMove.a, columns), to: rowCol(lastMove.b, columns) }
      : null;

  return (
    <div className="cap-board-wrap">
      <div
        className="cap-board-frame"
        style={{ '--cap-columns': columns, '--cap-rows': rows } as CSSProperties}
      >
        <ol className="cap-row-numbers" aria-hidden="true">
          {Array.from({ length: rows }, (_, row) => (
            <li key={row}>{row + 1}</li>
          ))}
        </ol>
        <div
          className="cap-board"
          role="grid"
          aria-rowcount={rows}
          aria-colcount={columns}
          onKeyDown={onKeyDown}
        >
          {Array.from({ length: rows }, (_, row) => (
            <div key={row} role="row" aria-rowindex={row + 1} className="cap-row">
              {cells.slice(row * columns, (row + 1) * columns).map((cell, offset) => {
                const index = row * columns + offset;
                const col = offset + 1;
                const justPaired =
                  lastMove?.kind === 'PAIR' && (lastMove.a === index || lastMove.b === index);
                const justAdded = lastMove?.kind === 'ADD' && index >= lastMove.from;
                const isRefused = refused !== null && (refused.a === index || refused.b === index);
                const unavailable = !canPick || cell === null;
                const classes = ['cap-cell'];
                if (cell === null) classes.push('cleared');
                if (selected === index) classes.push('selected');
                if (justPaired) classes.push('just-paired', seatClass(view, lastMove.playerId));
                if (justAdded) classes.push('just-added');
                // Two names for one shake, taken in turn, so the same pair refused again shakes again
                // without remounting the button and losing focus.
                if (isRefused)
                  classes.push('refused', refused.key % 2 ? 'refused-odd' : 'refused-even');
                const style =
                  justAdded && lastMove?.kind === 'ADD'
                    ? ({
                        '--cap-row-delay': `${addedRowIndex(index, lastMove.from, columns) * ROW_STAGGER_MS}ms`,
                      } as CSSProperties)
                    : undefined;
                return (
                  <div key={index} role="gridcell" aria-colindex={col} className="cap-gridcell">
                    <button
                      ref={(element) => {
                        cellRefs.current[index] = element;
                      }}
                      type="button"
                      className={classes.join(' ')}
                      style={style}
                      tabIndex={index === tabStop ? 0 : -1}
                      // Not `disabled`: the cell stays reachable by keyboard and is still read out.
                      aria-disabled={unavailable}
                      aria-pressed={selected === index}
                      aria-label={
                        cell === null ? text.cleared(row + 1, col) : text.cell(cell, row + 1, col)
                      }
                      onFocus={() => setFocusIndex(index)}
                      onClick={() => {
                        if (!unavailable) onPick(index);
                      }}
                    >
                      {cell}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
          {pairLine && lastMove?.kind === 'PAIR' && (
            <svg
              key={view.moveCount}
              className={`cap-pair-line ${seatClass(view, lastMove.playerId)}`}
              viewBox={`0 0 ${columns} ${rows}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <line
                x1={pairLine.from.col + 0.5}
                y1={pairLine.from.row + 0.5}
                x2={pairLine.to.col + 0.5}
                y2={pairLine.to.row + 0.5}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
