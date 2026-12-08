import { quanIndexOf, type OAnQuanMove } from '@bgp/game-o-an-quan';
import { useEffect, useState } from 'react';

/** The board at one moment of a move being played out. */
export interface ReplayFrame {
  /** Whose move this is a moment of. */
  playerId: string;
  pits: number[];
  quan: boolean[];
  /** Stones still in the player's hand. */
  hand: number;
  /** The pit this moment is about. */
  pit: number;
  kind: 'PICKUP' | 'SOW' | 'CAPTURE';
  /** For a capture, the stones and the quan it took off the board. */
  taken: { dan: number; quan: boolean } | null;
}

/** The move as a film: the board after each handful lifted, stone dropped and pit taken. */
export function framesOf(move: OAnQuanMove, cellsPerSide: number): ReplayFrame[] {
  const pits = [...move.before.pits];
  const quan = [...move.before.quan];
  let hand = 0;
  return move.steps.map((step) => {
    if (step.type === 'PICKUP') {
      hand = step.count;
      pits[step.pit] = 0;
    } else if (step.type === 'SOW') {
      hand -= 1;
      pits[step.pit] = (pits[step.pit] ?? 0) + 1;
    } else {
      pits[step.pit] = 0;
      const index = quanIndexOf(cellsPerSide, step.pit);
      if (step.quan && index !== -1) quan[index] = false;
    }
    return {
      playerId: move.playerId,
      pits: [...pits],
      quan: [...quan],
      hand,
      pit: step.pit,
      kind: step.type,
      taken: step.type === 'CAPTURE' ? { dan: step.dan, quan: step.quan } : null,
    };
  });
}

/**
 * How long each moment stays on screen, whatever the length of the move: slow enough to watch
 * every handful lifted and every stone dropped, lingering a little on lifting and taking.
 */
const STEP_DELAY: Record<ReplayFrame['kind'], number> = {
  PICKUP: 800,
  SOW: 500,
  CAPTURE: 900,
};

export function stepDelay(kind: ReplayFrame['kind']): number {
  return STEP_DELAY[kind];
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface Playback {
  key: string;
  /** What is left to show, oldest first. */
  frames: ReplayFrame[];
  /** The frame on show, or null once everything has been played out. */
  index: number | null;
}

/**
 * Plays the last move out stone by stone whenever the match moves on; `key` names the moment
 * the match is at. A move that arrives while another is still being shown waits its turn, so a
 * quick reply does not cut the viewer's own move short. The state the page opens on is shown as
 * it is, and so is every state when the viewer asked for less motion.
 */
export function useReplay(
  move: OAnQuanMove | null,
  key: string,
  cellsPerSide: number,
): { frame: ReplayFrame | null; skip(): void } {
  const [playback, setPlayback] = useState<Playback>({ key, frames: [], index: null });

  let current = playback;
  if (playback.key !== key) {
    const waiting = playback.index === null ? [] : playback.frames.slice(playback.index);
    const frames =
      move && !prefersReducedMotion() ? [...waiting, ...framesOf(move, cellsPerSide)] : [];
    current = { key, frames, index: frames.length > 0 ? 0 : null };
    setPlayback(current);
  }

  const { index } = current;
  const frameCount = current.frames.length;
  const kind = index === null ? null : (current.frames[index]?.kind ?? null);
  useEffect(() => {
    if (index === null || kind === null) return;
    const timer = setTimeout(() => {
      setPlayback((now) =>
        now.key === key && now.index === index
          ? { ...now, index: index + 1 < frameCount ? index + 1 : null }
          : now,
      );
    }, stepDelay(kind));
    return () => clearTimeout(timer);
  }, [index, key, frameCount, kind]);

  return {
    frame: index === null ? null : (current.frames[index] ?? null),
    skip: () => setPlayback({ key, frames: [], index: null }),
  };
}
