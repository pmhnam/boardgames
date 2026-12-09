/**
 * How words are compared. Players type the same word many ways: capitals, extra spaces,
 * composed or decomposed accents, and the tone mark of "hoà"/"hòa" on either vowel. All of
 * them become one canonical form here, used both for the dictionary and for what is typed.
 */

/** The combining tone marks, as left by NFD: huyền, sắc, hỏi, ngã, nặng. */
const TONE_MARKS = /[̣̀́̉̃]/u;

/** The letters a Vietnamese syllable is written with, once in NFC and lower case. */
const SYLLABLE = /^[a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]+$/u;

/** Spaces, hyphens and the like between syllables. */
const SEPARATORS = /[\s\-‐‑–—_]+/u;

/**
 * Puts the tone of an open "oa", "oe" or "uy" on its first vowel ("hoà" → "hòa",
 * "thuỷ" → "thủy"), the newer of the two spellings in use. "qu" is a consonant, so "quý"
 * keeps its tone where it is.
 */
function placeTone(syllable: string): string {
  const letters = [...syllable.normalize('NFD')];
  const toneIndex = letters.findIndex((letter) => TONE_MARKS.test(letter));
  if (toneIndex < 0) return syllable;
  const tone = letters[toneIndex] as string;
  letters.splice(toneIndex, 1);
  const bare = letters.join('');
  const match = /(^|[^q])(oa|oe|uy)$/u.exec(bare);
  if (!match) return syllable;
  const firstVowel = bare.length - 2;
  return (bare.slice(0, firstVowel + 1) + tone + bare.slice(firstVowel + 1)).normalize('NFC');
}

/** One syllable in canonical form, or null if it is not written like a Vietnamese syllable. */
export function normalizeSyllable(raw: string): string | null {
  const lower = raw.normalize('NFC').toLowerCase();
  if (!SYLLABLE.test(lower)) return null;
  return placeTone(lower);
}

/** The syllables of a word in canonical form, or null if any of them is not one. */
export function splitWord(raw: string): string[] | null {
  const parts = raw.normalize('NFC').trim().split(SEPARATORS).filter(Boolean);
  if (parts.length === 0) return null;
  const syllables: string[] = [];
  for (const part of parts) {
    const syllable = normalizeSyllable(part);
    if (syllable === null) return null;
    syllables.push(syllable);
  }
  return syllables;
}

/** A word of exactly two syllables, in canonical form ("Mèo  Con" → "mèo con"), else null. */
export function normalizeWord(raw: string): string | null {
  const syllables = splitWord(raw);
  return syllables && syllables.length === 2 ? syllables.join(' ') : null;
}

export function firstSyllable(word: string): string {
  return word.slice(0, word.indexOf(' '));
}

export function lastSyllable(word: string): string {
  return word.slice(word.indexOf(' ') + 1);
}
