/** A spot on a tile, measured from its middle: x runs east, z runs south, towards the viewer. */
export interface Spot {
  x: number;
  z: number;
}

/**
 * Numbers from 0 up to 1 that are the same every time for the same key, so a tile's trees
 * stand where they stood the last time it was drawn.
 */
export function seeded(key: string): () => number {
  let state = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    state = Math.imul(state ^ key.charCodeAt(index), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** Half the width of the strip a tile keeps clear for its number token. */
export const TOKEN_CLEAR_X = 15;
/** How far north of the middle that strip starts: the token stands south of it. */
export const TOKEN_CLEAR_Z = -3;

/** Whether something `reach` wide at a spot would stand on the number token or in front of it. */
export function hidesToken(spot: Spot, reach = 0): boolean {
  return Math.abs(spot.x) < TOKEN_CLEAR_X + reach && spot.z > TOKEN_CLEAR_Z - reach;
}

/**
 * Up to `count` spots on a tile, no two closer than `gap`, none further than `radius` from
 * the middle and none hiding the number token. A crowded tile gets fewer rather than a pile.
 */
export function scatter(
  random: () => number,
  count: number,
  { radius, gap, reach = 0 }: { radius: number; gap: number; reach?: number },
): Spot[] {
  const spots: Spot[] = [];
  for (let attempt = 0; attempt < count * 40 && spots.length < count; attempt += 1) {
    // The square root spreads them evenly over the disc instead of bunching them in the middle.
    const distance = radius * Math.sqrt(random());
    const angle = random() * Math.PI * 2;
    const spot = { x: distance * Math.cos(angle), z: distance * Math.sin(angle) };
    if (hidesToken(spot, reach)) continue;
    if (spots.some((other) => Math.hypot(other.x - spot.x, other.z - spot.z) < gap)) continue;
    spots.push(spot);
  }
  return spots;
}
