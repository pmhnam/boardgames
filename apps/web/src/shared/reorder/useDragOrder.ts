import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { dropIndex, moveItem } from './list-order';

interface Drag {
  id: string;
  from: number;
  to: number;
  pointerId: number;
  middles: number[];
}

/**
 * Puts the rows of an `<ol>` in a new order: each is dragged by its grip, by mouse or finger, or
 * moved one place with the arrow keys on it. `onMove` is told once, when a row is put down.
 */
export function useDragOrder(onMove: (id: string, from: number, to: number) => void) {
  const listRef = useRef<HTMLOListElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const start = (event: PointerEvent<HTMLButtonElement>, id: string, from: number) => {
    if (event.button !== 0) return;
    const rows = listRef.current?.querySelectorAll<HTMLElement>(':scope > li') ?? [];
    const middles = [...rows].map((row) => {
      const box = row.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id, from, to: from, pointerId: event.pointerId, middles });
  };

  const follow = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const to = dropIndex(drag.middles, drag.from, event.clientY);
    if (to !== drag.to) setDrag({ ...drag, to });
  };

  const drop = (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    setDrag(null);
    onMove(drag.id, drag.from, drag.to);
  };

  const nudge = (event: KeyboardEvent<HTMLButtonElement>, id: string, at: number) => {
    const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (by === 0) return;
    event.preventDefault();
    onMove(id, at, at + by);
  };

  return {
    listRef,
    /** The row being dragged, while one is. */
    draggedId: drag?.id ?? null,
    /** The list as it would be if the row were put down now. */
    preview: <T>(list: readonly T[]): readonly T[] =>
      drag ? moveItem(list, drag.from, drag.to) : list,
    /** Goes on the grip of the row at `index`. */
    gripProps: (id: string, index: number) => ({
      onPointerDown: (event: PointerEvent<HTMLButtonElement>) => start(event, id, index),
      onPointerMove: follow,
      onPointerUp: drop,
      onPointerCancel: () => setDrag(null),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => nudge(event, id, index),
    }),
  };
}
