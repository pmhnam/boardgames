import type { GameDefinitionDto } from '@bgp/shared-types';
import type { Locale } from '../shared/i18n/locales';
import { getGameUi } from './registry';

/** One line on what a game is: an administrator's wording, or else the one it ships with. */
export function gameTagline(
  game: Pick<GameDefinitionDto, 'gameType' | 'description'>,
  locale: Locale,
): string | null {
  return game.description[locale] ?? getGameUi(game.gameType)?.card?.tagline[locale] ?? null;
}
