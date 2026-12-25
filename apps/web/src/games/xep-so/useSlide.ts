import { useLayoutEffect, useRef, type RefObject } from 'react';

const SLIDE_MS = 160;

/**
 * Lets the tiles in a box slide to their new places whenever `layout` changes, rather than jump.
 * Each is known by its `data-tile`. Offsets are read, not rects: they are where a tile belongs,
 * even while it is still on its way there.
 */
export function useSlide(layout: string): RefObject<HTMLDivElement | null> {
  const box = useRef<HTMLDivElement>(null);
  const places = useRef(new Map<string, { left: number; top: number }>());

  useLayoutEffect(() => {
    const before = places.current;
    const now = new Map<string, { left: number; top: number }>();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.current?.querySelectorAll<HTMLElement>('[data-tile]').forEach((tile) => {
      const id = tile.dataset.tile as string;
      const place = { left: tile.offsetLeft, top: tile.offsetTop };
      now.set(id, place);
      const from = before.get(id);
      if (still || !from || (from.left === place.left && from.top === place.top)) return;
      tile.animate(
        [
          { transform: `translate(${from.left - place.left}px, ${from.top - place.top}px)` },
          { transform: 'none' },
        ],
        { duration: SLIDE_MS, easing: 'ease-out' },
      );
    });
    places.current = now;
  }, [layout]);

  return box;
}
