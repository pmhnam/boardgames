import type { BotStrategy } from '@bgp/game-core';
import type { NoiTuAction } from '../domain/actions.js';
import { isKnownSyllable } from '../dictionary/lookup.js';
import { lastSyllable } from '../dictionary/normalize.js';
import { knownContinuations } from '../rules/word.rules.js';
import type { NoiTuView } from '../visibility/public-view.js';

/** How often an easy bot draws a blank though it knows a word, so a beginner can win. */
const EASY_BLANK_CHANCE = 0.12;

/**
 * Plays from its own view and the public dictionary. Easy picks any word it knows and now and
 * then blanks; normal picks any; hard picks the word that leaves the next player the fewest
 * ways on. On a word put to the vote, easy and normal let it through if both its syllables are
 * real ones (the dictionary lacks many everyday pairs, like "con mèo"); hard only trusts the
 * dictionary.
 */
export const NoiTuBot: BotStrategy<NoiTuView, NoiTuAction> = {
  chooseAction({ view, level, random }) {
    if (view.legal.vote && view.vote) {
      const real = view.vote.word.split(' ').every(isKnownSyllable);
      return { type: 'VOTE', accept: level !== 'hard' && real };
    }

    const lists = { addedWords: view.addedWords, removedWords: view.removedWords };
    const used = new Set(view.chain.map((link) => link.word));
    const candidates = knownContinuations(lists, view.syllable, used);
    if (candidates.length === 0) return { type: 'GIVE_UP' };
    if (level === 'easy' && random.next() < EASY_BLANK_CHANCE) return { type: 'GIVE_UP' };
    if (level !== 'hard') return { type: 'SAY', word: random.pick(candidates) };

    let best: string[] = [];
    let fewest = Infinity;
    for (const word of candidates) {
      const after = new Set(used).add(word);
      const left = knownContinuations(lists, lastSyllable(word), after).length;
      if (left < fewest) {
        fewest = left;
        best = [word];
      } else if (left === fewest) {
        best.push(word);
      }
    }
    return { type: 'SAY', word: random.pick(best) };
  },
};
