import type { XepSoView } from '@bgp/game-xep-so';
import { TileFace, tileLabel } from './TileFace';
import { sortRack } from './rack-order';
import type { XepSoText } from './text';

/** How it ended: who won, and what everyone was left holding. */
export function Outcome({
  view,
  viewerId,
  nameOf,
  text,
}: {
  view: XepSoView;
  viewerId: string | null;
  nameOf(playerId: string): string;
  text: XepSoText;
}) {
  if (view.ending === null) return null;
  const won = viewerId !== null && view.winnerIds.includes(viewerId);
  const ranked = [...view.players].sort((a, b) => (b.final?.score ?? 0) - (a.final?.score ?? 0));
  return (
    <section className="xs-outcome">
      <div role="status">
        <strong className="xs-outcome-title">
          {won && view.winnerIds.length === 1
            ? text.youWon
            : text.won(view.winnerIds.map(nameOf).join(' & '))}
        </strong>
        <p className="muted">{text.ending[view.ending]}</p>
      </div>
      <ol className="xs-results">
        {ranked.map(({ playerId, final }) =>
          final ? (
            <li key={playerId} className={view.winnerIds.includes(playerId) ? 'winner' : undefined}>
              <span className="xs-result-name">{nameOf(playerId)}</span>
              <strong className="xs-result-score">
                {final.score > 0 ? `+${final.score}` : final.score}
              </strong>
              <span className="muted">{text.left(final.rackPoints)}</span>
              {final.rack.length > 0 && (
                <span className="xs-result-rack">
                  {sortRack(final.rack, 'suit').map((tile) => (
                    <span
                      key={tile.id}
                      className={`xs-tile small ${tile.suit ?? 'wild'}`}
                      role="img"
                      aria-label={tileLabel(tile, text)}
                    >
                      <TileFace tile={tile} />
                    </span>
                  ))}
                </span>
              )}
            </li>
          ) : null,
        )}
      </ol>
    </section>
  );
}
