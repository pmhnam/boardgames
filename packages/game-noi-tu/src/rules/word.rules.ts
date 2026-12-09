import { dictionaryWordsStartingWith, inDictionary } from '../dictionary/lookup.js';
import { firstSyllable, lastSyllable } from '../dictionary/normalize.js';
import type { ChainLink } from '../domain/state.js';

/** The operator's changes to the bundled dictionary. */
export interface WordLists {
  addedWords: readonly string[];
  removedWords: readonly string[];
}

/** Whether a word counts without a vote: in the dictionary or added, and not removed. */
export function isKnownWord(lists: WordLists, word: string): boolean {
  if (lists.removedWords.includes(word)) return false;
  return inDictionary(word) || lists.addedWords.includes(word);
}

/** The syllable the next word must start with. */
export function syllableToFollow(chain: readonly ChainLink[]): string {
  const last = chain[chain.length - 1];
  if (!last) throw new Error('The chain always starts with a word');
  return lastSyllable(last.word);
}

/** Known words that could follow this syllable and have not been said, sorted. */
export function knownContinuations(
  lists: WordLists,
  syllable: string,
  used: ReadonlySet<string>,
): string[] {
  const words = new Set(dictionaryWordsStartingWith(syllable));
  for (const word of lists.addedWords) if (firstSyllable(word) === syllable) words.add(word);
  return [...words].filter((word) => !used.has(word) && !lists.removedWords.includes(word)).sort();
}

export function usedWords(chain: readonly ChainLink[]): Set<string> {
  return new Set(chain.map((link) => link.word));
}
