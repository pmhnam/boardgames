import { useSyncExternalStore } from 'react';

/** How a table is drawn: seen from above and flat, or in depth. */
export type ViewMode = '2d' | '3d';

/** What a stored choice means: anything but a chosen flat table is the table in depth. */
export function parseViewMode(stored: string | null): ViewMode {
  return stored === '2d' ? '2d' : '3d';
}

export function otherViewMode(mode: ViewMode): ViewMode {
  return mode === '3d' ? '2d' : '3d';
}

/** One game's choice between the two, kept in this browser under `key`. */
export function createViewMode(key: string) {
  const listeners = new Set<() => void>();

  function read(): ViewMode {
    try {
      return parseViewMode(localStorage.getItem(key));
    } catch {
      return '3d';
    }
  }

  let current: ViewMode = typeof window === 'undefined' ? '3d' : read();

  return {
    set(mode: ViewMode): void {
      current = mode;
      try {
        localStorage.setItem(key, mode);
      } catch {
        // Kept for this page only.
      }
      for (const listener of listeners) listener();
    },
    use(): ViewMode {
      return useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => current,
        () => '3d',
      );
    },
  };
}
