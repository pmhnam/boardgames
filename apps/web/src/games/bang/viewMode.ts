import { useSyncExternalStore } from 'react';

/** How the table is drawn: seen from above and flat, or in depth from the viewer's chair. */
export type ViewMode = '2d' | '3d';

const KEY = 'bang-view-mode';
const listeners = new Set<() => void>();

/** What a stored choice means: anything but a chosen flat table is the table in depth. */
export function parseViewMode(stored: string | null): ViewMode {
  return stored === '2d' ? '2d' : '3d';
}

export function otherViewMode(mode: ViewMode): ViewMode {
  return mode === '3d' ? '2d' : '3d';
}

function read(): ViewMode {
  try {
    return parseViewMode(localStorage.getItem(KEY));
  } catch {
    return '3d';
  }
}

let current: ViewMode = typeof window === 'undefined' ? '3d' : read();

export function setViewMode(mode: ViewMode): void {
  current = mode;
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Kept for this page only.
  }
  for (const listener of listeners) listener();
}

/** The viewer's choice, kept in this browser. */
export function useViewMode(): ViewMode {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
    () => '3d',
  );
}
