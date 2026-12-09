/**
 * What to send for what the speaker typed after the syllable they must follow: usually just
 * the second syllable, but a whole word typed out is taken as it is. Null for nothing typed.
 * The server judges whether the word is any good.
 */
export function wordToSend(syllable: string, typed: string): string | null {
  const trimmed = typed.trim().replace(/\s+/g, ' ');
  if (!trimmed) return null;
  return trimmed.includes(' ') ? trimmed : `${syllable} ${trimmed}`;
}
