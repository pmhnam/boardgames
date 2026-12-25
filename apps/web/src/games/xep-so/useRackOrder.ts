import { useState } from 'react';
import { parseRackOrder, type RackOrder } from './rack-order';

const KEY = 'bgp-xep-so-rack';

/** How the viewer keeps their rack, for as long as this tab is on the match, reloads included. */
export function useRackOrder(matchId: string): [RackOrder, (order: RackOrder) => void] {
  const [order, setOrder] = useState<RackOrder>(() => {
    try {
      return parseRackOrder(sessionStorage.getItem(KEY), matchId);
    } catch {
      return 'suit';
    }
  });
  return [
    order,
    (next) => {
      setOrder(next);
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ matchId, order: next }));
      } catch {
        // Kept for this page only.
      }
    },
  ];
}
