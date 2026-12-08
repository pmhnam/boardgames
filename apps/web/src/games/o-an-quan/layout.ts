import { cellsOf, quanPits } from '@bgp/game-o-an-quan';

export interface TableLayout {
  /** The quan pit drawn at the left end, and the one at the right. */
  left: number;
  right: number;
  /** The far row and the near row of squares, each from left to right. */
  top: number[];
  bottom: number[];
}

/**
 * Where each pit is drawn when `bottomSeat` sits at the near side. The ring keeps its order
 * whichever seat that is, so rising pit numbers always run anticlockwise on screen: along the
 * near row to the right, and back along the far row to the left.
 */
export function tableLayout(cellsPerSide: number, bottomSeat: number): TableLayout {
  const [first, second] = quanPits(cellsPerSide);
  const near = bottomSeat === 1 ? 1 : 0;
  return {
    left: near === 0 ? first : second,
    right: near === 0 ? second : first,
    top: cellsOf(cellsPerSide, near === 0 ? 1 : 0).reverse(),
    bottom: cellsOf(cellsPerSide, near),
  };
}

export interface GridCell {
  /** CSS grid-row and grid-column of the pit on the board. */
  row: string;
  column: number;
}

/**
 * The grid area a pit takes up: the quan pits span both rows at either end, the squares sit
 * between them. Anything that has to be drawn on top of a pit is placed with this as well.
 */
export function gridCellOf(layout: TableLayout, pit: number): GridCell {
  if (pit === layout.left) return { row: '1 / span 2', column: 1 };
  if (pit === layout.right) return { row: '1 / span 2', column: layout.top.length + 2 };
  const top = layout.top.indexOf(pit);
  if (top !== -1) return { row: '1', column: top + 2 };
  return { row: '2', column: layout.bottom.indexOf(pit) + 2 };
}

export interface Pebble {
  /** Centre, in percent of the pit's box. */
  x: number;
  y: number;
  /** Which of the stone shades to use. */
  shade: number;
}

export const MAX_PEBBLES = 14;

const GOLDEN_ANGLE = 2.399963;

/**
 * Where to draw the stones of a pit: a loose spiral out from the middle, the same every time
 * for the same pit and count so that stones do not jump about between renders.
 */
export function pebbles(pit: number, count: number): Pebble[] {
  const shown = Math.min(count, MAX_PEBBLES);
  return Array.from({ length: shown }, (_, index) => {
    const radius = shown === 1 ? 0 : 30 * Math.sqrt((index + 0.5) / shown);
    const angle = index * GOLDEN_ANGLE + pit;
    return {
      x: 50 + radius * Math.cos(angle),
      y: 50 + radius * Math.sin(angle),
      shade: (pit * 7 + index * 3) % 4,
    };
  });
}
