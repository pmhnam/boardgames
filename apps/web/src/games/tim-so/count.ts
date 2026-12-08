import { isTimSoCountOnOffer, type TimSoConfig } from '@bgp/game-tim-so';

/** What the host typed, as a count the config allows, or null while it is not one. */
export function typedCount(config: TimSoConfig, typed: string): number | null {
  if (!/^\d+$/.test(typed.trim())) return null;
  const count = Number(typed.trim());
  return isTimSoCountOnOffer(config, count) ? count : null;
}
