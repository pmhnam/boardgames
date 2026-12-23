import {
  GAME_DESCRIPTION_MAX_LENGTH,
  GAME_NAME_MAX_LENGTH,
  type AdminGameDto,
  type UpdateGameListingRequest,
} from '@bgp/shared-types';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { getGameUi } from '../../games/registry';
import { errorText } from '../../shared/i18n/errors';
import { useT } from '../../shared/i18n/useT';
import { draftChanges, toDraft, type ListingDraft } from './game-listing-form';

interface Props {
  game: AdminGameDto;
  /** Resolves once saved; a rejection is shown and leaves the form open. */
  onSave(changes: UpdateGameListingRequest): Promise<unknown>;
  onClose(): void;
}

/** A game's name and description. Mounted only while open; `onClose` is the cue to unmount it. */
export function GameEditDialog({ game, onSave, onClose }: Props) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(() => toDraft(game));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const tagline = getGameUi(game.gameType)?.card?.tagline;

  useEffect(() => {
    const dialog = dialogRef.current;
    // StrictMode runs this twice, and showModal() throws on a dialog that is already open.
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // Through close(), not by unmounting, so the browser hands focus back to what opened it.
  const close = () => dialogRef.current?.close();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const changes = draftChanges(game, draft);
    if (!changes) return close();
    setSaving(true);
    setError(null);
    onSave(changes).then(close, (failure: unknown) => {
      setSaving(false);
      setError(failure);
    });
  };

  const field = (name: keyof ListingDraft, label: string, original = '', maxLength: number) => (
    <label>
      {label}
      <input
        value={draft[name]}
        placeholder={original}
        maxLength={maxLength}
        disabled={saving}
        onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
      />
    </label>
  );

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby="admin-game-edit-title"
      onClose={onClose}
      onCancel={(event) => {
        if (saving) event.preventDefault();
      }}
    >
      <form className="confirm-dialog-body admin-game-form" onSubmit={submit}>
        <h2 id="admin-game-edit-title">{t('admin.games.editTitle', { game: game.displayName })}</h2>
        <p className="muted">{t('admin.games.editHint')}</p>
        {field('name', t('admin.games.name'), game.defaultDisplayName, GAME_NAME_MAX_LENGTH)}
        {field('vi', t('admin.games.descriptionVi'), tagline?.vi, GAME_DESCRIPTION_MAX_LENGTH)}
        {field('en', t('admin.games.descriptionEn'), tagline?.en, GAME_DESCRIPTION_MAX_LENGTH)}
        {error != null && (
          <p className="error" role="alert">
            {errorText(t, error)}
          </p>
        )}
        <div className="confirm-dialog-actions">
          <button type="button" className="secondary" disabled={saving} onClick={close}>
            {t('common.cancel')}
          </button>
          <button type="submit" disabled={saving}>
            {t(saving ? 'admin.games.saving' : 'admin.games.save')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
