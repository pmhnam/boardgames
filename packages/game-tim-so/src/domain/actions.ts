/**
 * Circle a number. The number is named, rather than meaning "the next one", so that a claim
 * which lost the race is refused instead of quietly taking the number after it.
 */
export interface ClaimAction {
  type: 'CLAIM';
  number: number;
}

export type TimSoAction = ClaimAction;
