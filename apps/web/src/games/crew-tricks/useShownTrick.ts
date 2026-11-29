import type { CrewTricksView, TrickView } from '@bgp/game-crew-tricks';
import { useEffect, useRef, useState } from 'react';

/** How long a finished trick lies on the table before it is swept to its winner. */
export const TRICK_REST_MS = 1100;
/** How long the sweep takes. The stylesheet's transition is the same length. */
export const TRICK_SWEEP_MS = 450;

/**
 * - `live`: the trick being played.
 * - `won`: a trick that has just ended, lying where it was played with its winner marked.
 * - `swept`: the same trick on its way to the winner's seat.
 */
export type TrickStage = 'live' | 'won' | 'swept';

export interface ShownTrick {
  trick: TrickView;
  stage: TrickStage;
}

/**
 * Which trick the table shows. The server replaces a finished trick with an empty one at once,
 * and a bot may lead the next before anyone has seen who won, so the finished trick is kept
 * on the table for a moment first. The last trick of a match stays for good.
 */
export function useShownTrick(view: CrewTricksView): ShownTrick {
  const played = view.tricks.length;
  const seen = useRef(played);
  const [resting, setResting] = useState<{ index: number; stage: 'won' | 'swept' } | null>(null);

  useEffect(() => {
    const before = seen.current;
    seen.current = played;
    // A match opened part-way through has nothing to catch up on.
    if (played <= before) return;

    setResting({ index: played - 1, stage: 'won' });
    const sweep = window.setTimeout(
      () => setResting({ index: played - 1, stage: 'swept' }),
      TRICK_REST_MS,
    );
    const clear = window.setTimeout(() => setResting(null), TRICK_REST_MS + TRICK_SWEEP_MS);
    return () => {
      window.clearTimeout(sweep);
      window.clearTimeout(clear);
    };
  }, [played]);

  const last = view.tricks[played - 1];
  if (view.phase === 'FINISHED' && last) return { trick: last, stage: 'won' };

  const held = resting ? view.tricks[resting.index] : undefined;
  if (resting && held) return { trick: held, stage: resting.stage };
  return { trick: view.trick, stage: 'live' };
}
