/**
 * How far the server's clock is ahead of this one, from a message stamped with the server's
 * time when it was built and read here at `receivedAt`. Network delay makes it a little low,
 * which only ever shows a countdown a moment generous.
 */
export function clockOffsetMs(serverNow: string | undefined, receivedAt: number): number {
  if (!serverNow) return 0;
  const server = Date.parse(serverNow);
  return Number.isNaN(server) ? 0 : server - receivedAt;
}

/** Milliseconds left until `at` on the server's clock, never below zero. */
export function msLeft(at: string, offsetMs: number, clientNow: number): number {
  return Math.max(0, Date.parse(at) - (clientNow + offsetMs));
}
