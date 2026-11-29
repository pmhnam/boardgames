/** A suit and the ranks it runs to, from 1. Which suits exist is config, not code. */
export interface SuitConfig {
  id: string;
  maxRank: number;
}

export interface Card {
  suit: string;
  rank: number;
}

export function sameCard(a: Card, b: Card): boolean {
  return a.suit === b.suit && a.rank === b.rank;
}
