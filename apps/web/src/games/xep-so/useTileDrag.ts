import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import type { Target } from './draft';

/** How far a press has to travel before it is a drag rather than a tap. */
const DRAG_THRESHOLD_PX = 6;

/** What `data-drop` says for a place tiles can be dropped. */
export function dropName(target: Target): string {
  return typeof target === 'object' ? `set:${target.set}` : target;
}

function targetNamed(name: string | undefined): Target | null {
  if (name === 'new' || name === 'rack') return name;
  return name?.startsWith('set:') ? { set: name.slice(4) } : null;
}

interface Drag {
  ids: ReadonlySet<string>;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  over: string | null;
}

export interface TileDrag {
  /** The tiles in hand once a press has become a drag; null otherwise. */
  dragging: ReadonlySet<string> | null;
  /** The `data-drop` of the place under the pointer. */
  over: string | null;
  /** Goes on the element that follows the pointer. */
  ghost: RefObject<HTMLDivElement | null>;
  start(ids: ReadonlySet<string>, event: ReactPointerEvent<HTMLElement>): void;
  /** Whether the click now arriving only ends a drag. */
  endsDrag(): boolean;
}

export function useTileDrag(onDrop: (ids: ReadonlySet<string>, target: Target) => void): TileDrag {
  const [drag, setDragState] = useState<Drag | null>(null);
  const current = useRef<Drag | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0, y: 0 });
  const swallowClick = useRef(false);
  // The listeners outlive a render; they reach the latest handler through here.
  const drop = useRef(onDrop);
  drop.current = onDrop;

  const setDrag = (next: Drag | null) => {
    current.current = next;
    setDragState(next);
  };
  const placeGhost = () => {
    const { x, y } = point.current;
    if (ghost.current) ghost.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  const pressed = drag !== null;
  useEffect(() => {
    if (!pressed) return;
    const onMove = (event: PointerEvent) => {
      const held = current.current;
      if (!held || event.pointerId !== held.pointerId) return;
      point.current = { x: event.clientX, y: event.clientY };
      placeGhost();
      const moved =
        held.moved ||
        Math.hypot(event.clientX - held.startX, event.clientY - held.startY) > DRAG_THRESHOLD_PX;
      const over =
        document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest<HTMLElement>('.xep-so [data-drop]')?.dataset.drop ?? null;
      if (moved !== held.moved || over !== held.over) setDrag({ ...held, moved, over });
    };
    const onEnd = (event: PointerEvent) => {
      const held = current.current;
      if (!held || event.pointerId !== held.pointerId) return;
      setDrag(null);
      if (!held.moved || event.type === 'pointercancel') return;
      // A drag ends with a click on whatever is under it; that click is not a tap.
      swallowClick.current = true;
      setTimeout(() => {
        swallowClick.current = false;
      }, 0);
      const target = targetNamed(held.over ?? undefined);
      if (target) drop.current(held.ids, target);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [pressed]);

  // The ghost appears with the drag, so its first place is set here rather than by a move.
  const moving = drag?.moved === true;
  useEffect(() => {
    if (moving) placeGhost();
  }, [moving]);

  return {
    dragging: moving ? drag.ids : null,
    over: moving ? drag.over : null,
    ghost,
    start(ids, event) {
      if (event.button !== 0) return;
      point.current = { x: event.clientX, y: event.clientY };
      setDrag({
        ids,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
        over: null,
      });
    },
    endsDrag: () => swallowClick.current,
  };
}
