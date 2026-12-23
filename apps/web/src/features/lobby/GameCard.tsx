import type { GameDefinitionDto } from '@bgp/shared-types';
import type { CSSProperties } from 'react';
import { gameTagline } from '../../games/gameTagline';
import { getGameUi } from '../../games/registry';
import { IconBot, IconPlus, IconUsers } from '../../shared/components/icons';
import { useLocale, useT } from '../../shared/i18n/useT';
import { gameHueStyle, gameInitial } from './GameIcon';
import { useTilt } from './useTilt';

/** One game on offer: what it is, who it is for, and the way into a room of it. */
export function GameCard({
  game,
  index,
  joinableRooms,
  onCreate,
  onShowRooms,
}: {
  game: GameDefinitionDto;
  /** Its place in the list: the cards come in one after another. */
  index: number;
  /** Rooms of this game with a free seat right now. */
  joinableRooms: number;
  onCreate(): void;
  /** Asked for when there are rooms to show: narrows the list below to this game. */
  onShowRooms(): void;
}) {
  const t = useT();
  const locale = useLocale();
  const card = getGameUi(game.gameType)?.card;
  const tagline = gameTagline(game, locale);
  const tilt = useTilt<HTMLLIElement>();
  const art = card?.icon ?? gameInitial(game.displayName);
  const className = ['game-card', card ? 'tinted' : null, card?.demo ? 'demo' : null]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      ref={tilt.ref}
      className={className}
      style={{ ...gameHueStyle(card?.hue), '--i': index } as CSSProperties}
      onPointerMove={tilt.onPointerMove}
      onPointerLeave={tilt.onPointerLeave}
    >
      {/* The box lid. A larger thing to aim at than the button, which says the same. */}
      <div className="game-card-art" aria-hidden="true" onClick={onCreate}>
        <span className="game-card-ghost">{art}</span>
        <span className="game-card-emoji">{art}</span>
        {joinableRooms > 0 && (
          <span className="game-card-live">
            <span className="live-dot" />
            {joinableRooms}
          </span>
        )}
        {card?.demo && <span className="game-card-flag">{t('card.demo')}</span>}
        <span className="game-card-glare" />
      </div>
      <div className="game-card-body">
        <h3>{game.displayName}</h3>
        {tagline && <p className="game-card-tagline">{tagline}</p>}
        <ul className="game-card-facts">
          <li className="chip">
            <IconUsers />
            {game.minPlayers === game.maxPlayers
              ? t('players.exact', { count: game.minPlayers })
              : t('players.range', { min: game.minPlayers, max: game.maxPlayers })}
          </li>
          {game.supportsBots && (
            <li className="chip">
              <IconBot />
              {t('card.bots')}
            </li>
          )}
        </ul>
        <div className="game-card-actions">
          {joinableRooms > 0 && (
            <button
              type="button"
              className="secondary game-card-waiting"
              aria-label={`${t('card.joinable', { count: joinableRooms })}: ${game.displayName}`}
              onClick={onShowRooms}
            >
              <span className="live-dot" aria-hidden="true" />
              {t('card.joinable', { count: joinableRooms })}
            </button>
          )}
          <button
            type="button"
            className="game-card-create"
            aria-label={`${t('create.submit')}: ${game.displayName}`}
            onClick={onCreate}
          >
            <IconPlus />
            {t('create.submit')}
          </button>
        </div>
      </div>
    </li>
  );
}
