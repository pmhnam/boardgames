import { useRef, type PointerEvent } from 'react';

const PROPERTIES = ['--tilt-x', '--tilt-y', '--glare-x', '--glare-y'] as const;

/**
 * Leans a card toward the cursor, as a card held in the hand turns to the light. It only
 * writes where the cursor is onto the element; the stylesheet decides what to make of it,
 * and makes nothing of it for someone who asked for less motion. A finger has no hover to
 * lean toward, so touches are left alone.
 */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  const onPointerMove = (event: PointerEvent<T>) => {
    const node = ref.current;
    if (!node || event.pointerType !== 'mouse') return;
    const box = node.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    node.style.setProperty('--tilt-x', `${((0.5 - y) * 7).toFixed(2)}deg`);
    node.style.setProperty('--tilt-y', `${((x - 0.5) * 9).toFixed(2)}deg`);
    node.style.setProperty('--glare-x', `${(x * 100).toFixed(1)}%`);
    node.style.setProperty('--glare-y', `${(y * 100).toFixed(1)}%`);
  };

  const onPointerLeave = () => {
    for (const property of PROPERTIES) ref.current?.style.removeProperty(property);
  };

  return { ref, onPointerMove, onPointerLeave };
}
