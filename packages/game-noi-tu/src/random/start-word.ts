import { createSeededRandom } from '@bgp/game-core';
import { allDictionaryWords } from '../dictionary/lookup.js';
import { lastSyllable } from '../dictionary/normalize.js';
import { isKnownWord, knownContinuations, type WordLists } from '../rules/word.rules.js';

/** A start word must leave the first speaker at least this many words to choose from. */
export const MIN_START_CONTINUATIONS = 5;

/**
 * The word a round starts from: at setup, and again after each player goes out. Keyed on the
 * seed and the number of draws so far, so a replay draws the same words.
 */
export function drawStartWord(
  seed: string,
  draws: number,
  lists: WordLists,
  used: ReadonlySet<string>,
): string {
  const pool = [...allDictionaryWords(), ...lists.addedWords].filter(
    (word) => !used.has(word) && isKnownWord(lists, word),
  );
  const random = createSeededRandom(`${seed}:start:${draws}`);
  // Most words lead on to plenty; a few tries find one without sorting through them all.
  for (let attempt = 0; attempt < 50 && pool.length > 0; attempt++) {
    const word = random.pick(pool);
    if (knownContinuations(lists, lastSyllable(word), used).length >= MIN_START_CONTINUATIONS) {
      return word;
    }
  }
  const fallback = pool.find(
    (word) => knownContinuations(lists, lastSyllable(word), used).length > 0,
  );
  if (!fallback) throw new Error('No word left to start from');
  return fallback;
}
