import type { SeatSpot } from '../../games/shared/seats';

/** How finely the oval is walked to measure it. */
const STEPS = 720;

/**
 * Where each seat goes round the waiting room's table, in seat order: in percent of the box the
 * ring of seats fills, whose edge the ring touches. The viewer sits at the bottom, nearest the
 * reader, and the rest follow clockwise; anyone watching sees the first seat there.
 *
 * The table is an oval `aspect` times as wide as it is tall, and the seats are spaced evenly
 * along its edge rather than by angle: by angle they would crowd together at the two ends.
 */
export function tableSpots(count: number, viewerIndex: number, aspect = 2.6): SeatSpot[] {
  if (count <= 0) return [];

  // The length of the edge from the bottom of the oval round to each step.
  const lengths = [0];
  let previous = point(0, aspect);
  for (let step = 1; step <= STEPS; step += 1) {
    const next = point(step, aspect);
    lengths.push(lengths[step - 1]! + Math.hypot(next.x - previous.x, next.y - previous.y));
    previous = next;
  }
  const whole = lengths[STEPS]!;

  const first = viewerIndex >= 0 && viewerIndex < count ? viewerIndex : 0;
  return Array.from({ length: count }, (_, index) => {
    const along = (((index - first + count) % count) / count) * whole;
    let step = 0;
    while (step < STEPS && lengths[step + 1]! <= along) step += 1;
    const span = lengths[step + 1]! - lengths[step]!;
    const part = span > 0 ? (along - lengths[step]!) / span : 0;
    const angle = angleAt(step + part);
    return {
      x: round(50 + 50 * Math.cos(angle)),
      y: round(50 + 50 * Math.sin(angle)),
    };
  });
}

/** Screen angles: a quarter turn is straight down, and they grow clockwise. */
function angleAt(step: number): number {
  return Math.PI / 2 + (step / STEPS) * 2 * Math.PI;
}

function point(step: number, aspect: number): SeatSpot {
  const angle = angleAt(step);
  return { x: aspect * Math.cos(angle), y: Math.sin(angle) };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
