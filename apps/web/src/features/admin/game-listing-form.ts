import type { AdminGameDto, UpdateGameListingRequest } from '@bgp/shared-types';

/** What is typed in the edit form. Empty means the game's own wording. */
export interface ListingDraft {
  name: string;
  vi: string;
  en: string;
}

type Listing = Pick<AdminGameDto, 'displayName' | 'defaultDisplayName' | 'description'>;

export function toDraft(game: Listing): ListingDraft {
  return {
    name: game.displayName === game.defaultDisplayName ? '' : game.displayName,
    vi: game.description.vi ?? '',
    en: game.description.en ?? '',
  };
}

/** Only what the form changed, so it does not undo what someone else has since. Null: nothing. */
export function draftChanges(game: Listing, draft: ListingDraft): UpdateGameListingRequest | null {
  const before = toDraft(game);
  const changed = (field: keyof ListingDraft) => draft[field].trim() !== before[field];
  const value = (field: keyof ListingDraft) => draft[field].trim() || null;

  const request: UpdateGameListingRequest = {};
  if (changed('name')) request.displayName = value('name');
  if (changed('vi') || changed('en')) {
    request.description = {
      ...(changed('vi') ? { vi: value('vi') } : {}),
      ...(changed('en') ? { en: value('en') } : {}),
    };
  }
  return Object.keys(request).length > 0 ? request : null;
}
