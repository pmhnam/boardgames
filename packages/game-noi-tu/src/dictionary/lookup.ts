import { firstSyllable } from './normalize.js';
import { WORDS } from './words.js';

interface Dictionary {
  words: ReadonlySet<string>;
  /** Words by their first syllable, each list sorted. */
  byFirst: ReadonlyMap<string, readonly string[]>;
  /** Every word, sorted: what seeded draws pick from. */
  all: readonly string[];
  /** Every syllable any word is made of. */
  syllables: ReadonlySet<string>;
}

let loaded: Dictionary | null = null;

/** Built on first use: the list is large and most imports (the web's) never look anything up. */
function dictionary(): Dictionary {
  if (loaded) return loaded;
  const all = WORDS ? WORDS.split('\n') : [];
  const byFirst = new Map<string, string[]>();
  const syllables = new Set<string>();
  for (const word of all) {
    for (const syllable of word.split(' ')) syllables.add(syllable);
    const first = firstSyllable(word);
    const list = byFirst.get(first);
    if (list) list.push(word);
    else byFirst.set(first, [word]);
  }
  loaded = { words: new Set(all), byFirst, all, syllables };
  return loaded;
}

/** Whether the bundled dictionary has this (canonical) word. */
export function inDictionary(word: string): boolean {
  return dictionary().words.has(word);
}

/** The bundled dictionary's words that start with this syllable, sorted. */
export function dictionaryWordsStartingWith(syllable: string): readonly string[] {
  return dictionary().byFirst.get(syllable) ?? [];
}

/** Every word of the bundled dictionary, sorted. */
export function allDictionaryWords(): readonly string[] {
  return dictionary().all;
}

/** Whether the dictionary has a word with this syllable in it: a real one, not a typo. */
export function isKnownSyllable(syllable: string): boolean {
  return dictionary().syllables.has(syllable);
}
