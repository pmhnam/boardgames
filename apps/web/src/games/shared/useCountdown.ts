import { useEffect, useMemo, useState } from 'react';
import { clockOffsetMs, msLeft } from './countdown';

const TICK_MS = 100;

/**
 * Milliseconds left until `at`, a time on the server's clock, kept current several times a
 * second. `serverNow` is the server's time on the message `at` came with: it corrects for this
 * device's clock being off. Null while there is nothing to count down to.
 */
export function useCountdown(
  at: string | null | undefined,
  serverNow: string | undefined,
): number | null {
  // Taken when a new message arrives, not on every render.
  const offset = useMemo(() => clockOffsetMs(serverNow, Date.now()), [serverNow]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!at) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [at]);

  return at ? msLeft(at, offset, now) : null;
}
