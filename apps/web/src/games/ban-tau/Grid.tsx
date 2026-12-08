import type { ShipPlacement } from '@bgp/game-ban-tau';
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { isBoardKey, moveFocus } from '../shared/gridFocus';
import { columnLabel, coordOf, type BanTauText } from './text';

export interface CellMarks {
  shot?: 'hit' | 'miss';
  /** The square the last shot landed on. */
  last?: boolean;
  /** A ship is drawn over this square, and what has become of it. */
  ship?: 'afloat' | 'sunk';
}

export type ShipLook = 'afloat' | 'sunk' | 'revealed' | 'preview-ok' | 'preview-bad' | 'lifted';

export interface DrawnShip {
  key: string;
  placement: ShipPlacement;
  length: number;
  look: ShipLook;
  /** Sunk by the shot just fired: it founders. */
  justSunk?: boolean;
  /** Refused a turn: it shakes. `key` restarts the shake. */
  shake?: number;
}

export const squareKey = (row: number, col: number) => `${row},${col}`;

interface GridProps {
  size: number;
  text: BanTauText;
  title: string;
  marks: Map<string, CellMarks>;
  ships: DrawnShip[];
  /** The big sea, or the small one kept in sight beside it. */
  scale: 'main' | 'mini';
  /** Shots can be fired here now. */
  target?: boolean;
  /** Ships are being placed here: touch drags ships instead of scrolling the page. */
  placing?: boolean;
  /** Counts every shot of the match, so a new one replays its splash. */
  shotKey: number;
  /** Said large over the sea when a ship has just gone down in it. */
  banner?: string | null;
  canClick?: (row: number, col: number) => boolean;
  onCell?: (row: number, col: number) => void;
  onHover?: (square: { row: number; col: number } | null) => void;
  onCellPointerDown?: (row: number, col: number, event: PointerEvent<HTMLButtonElement>) => void;
  footer?: ReactNode;
}

function shipStyle({ placement, length }: DrawnShip): CSSProperties {
  const row = placement.row + 2;
  const col = placement.col + 2;
  return placement.orientation === 'H'
    ? { gridRow: `${row}`, gridColumn: `${col} / span ${length}` }
    : { gridRow: `${row} / span ${length}`, gridColumn: `${col}` };
}

/** One seat's waters: the squared sea, the hulls drawn over it, and the shots on top. */
export function Grid({
  size,
  text,
  title,
  marks,
  ships,
  scale,
  target,
  placing,
  shotKey,
  banner,
  canClick,
  onCell,
  onHover,
  onCellPointerDown,
  footer,
}: GridProps) {
  const labels = Array.from({ length: size }, (_, index) => index);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [focusIndex, setFocusIndex] = useState(0);
  const tabStop = Math.min(focusIndex, size * size - 1);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!isBoardKey(event.key)) return;
    event.preventDefault();
    const next = moveFocus(tabStop, event.key, size, size * size);
    setFocusIndex(next);
    cellRefs.current[next]?.focus();
  }

  const classes = ['bt-waters', `bt-${scale}`];
  if (target) classes.push('bt-target');
  if (placing) classes.push('bt-placing');

  return (
    <section className={classes.join(' ')}>
      <h3 className="bt-title">{title}</h3>
      <div
        className="bt-grid"
        style={{ '--bt-size': size } as CSSProperties}
        role="grid"
        aria-label={title}
        aria-rowcount={size}
        aria-colcount={size}
        onKeyDown={onKeyDown}
        onMouseLeave={() => onHover?.(null)}
      >
        <span className="bt-corner" aria-hidden="true" style={{ gridArea: '1 / 1' }} />
        {labels.map((col) => (
          <span
            key={`c${col}`}
            className="bt-label"
            aria-hidden="true"
            style={{ gridArea: `1 / ${col + 2}` }}
          >
            {columnLabel(col)}
          </span>
        ))}
        {labels.map((row) => (
          <span
            key={`r${row}`}
            className="bt-label"
            aria-hidden="true"
            style={{ gridArea: `${row + 2} / 1` }}
          >
            {row + 1}
          </span>
        ))}

        <span className="bt-sea" aria-hidden="true" />
        {ships.map((ship) => (
          <span
            key={ship.shake ? `${ship.key}:${ship.shake}` : ship.key}
            className={[
              'bt-hull',
              ship.placement.orientation === 'H' ? 'h' : 'v',
              ship.look,
              ship.justSunk ? 'just-sunk' : '',
              ship.shake ? 'shake' : '',
            ].join(' ')}
            style={{ ...shipStyle(ship), '--bt-length': ship.length } as CSSProperties}
            aria-hidden="true"
          />
        ))}

        {labels.map((row) => (
          <div key={`r${row}`} role="row" aria-rowindex={row + 1} className="bt-row">
            {labels.map((col) => {
              const index = row * size + col;
              const mark = marks.get(squareKey(row, col)) ?? {};
              const cellClasses = ['bt-cell'];
              if (mark.shot) cellClasses.push(mark.shot);
              if (mark.ship === 'sunk') cellClasses.push('on-sunk');
              if (mark.last) cellClasses.push('last');
              const clickable = onCell !== undefined && (canClick?.(row, col) ?? true);
              const said = [
                mark.ship === 'sunk' ? text.cellSunk : mark.ship ? text.cellShip : null,
                mark.shot === 'hit' ? text.cellHit : mark.shot === 'miss' ? text.cellMiss : null,
              ].filter(Boolean);
              return (
                <div key={col} role="gridcell" aria-colindex={col + 1} className="bt-gridcell">
                  <button
                    ref={(element) => {
                      cellRefs.current[index] = element;
                    }}
                    type="button"
                    className={cellClasses.join(' ')}
                    style={{ gridArea: `${row + 2} / ${col + 2}` }}
                    data-row={row}
                    data-col={col}
                    tabIndex={index === tabStop ? 0 : -1}
                    // Not `disabled`: a square already fired at stays reachable and is read out.
                    aria-disabled={!clickable}
                    aria-label={`${text.cell(coordOf(row, col))}${said.length ? `: ${said.join(', ')}` : ''}`}
                    onClick={() => {
                      if (clickable) onCell?.(row, col);
                    }}
                    onPointerDown={(event) => onCellPointerDown?.(row, col, event)}
                    onMouseEnter={() => onHover?.({ row, col })}
                    onFocus={() => {
                      setFocusIndex(index);
                      onHover?.({ row, col });
                    }}
                  >
                    {mark.last && mark.shot && (
                      <span key={shotKey} className={`bt-fx ${mark.shot}`} aria-hidden="true" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ))}

        {banner && (
          <span key={shotKey} className="bt-banner" aria-hidden="true">
            {banner}
          </span>
        )}
      </div>
      {footer}
    </section>
  );
}
