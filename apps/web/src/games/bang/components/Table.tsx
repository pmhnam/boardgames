import type { CardView } from '@bgp/game-bang';
import type { CSSProperties, PointerEvent } from 'react';
import { Tip } from '../../shared/Tip';
import { pileHeight } from '../layout';
import { useBangText } from '../useBangText';
import { useViewMode } from '../viewMode';
import { CardBack, CardFace } from './CardFace';
import { PlayerSeat, type SeatTile } from './PlayerSeat';

/** How many cards high a pile stands, for the table in depth. */
function pileStyle(count: number): CSSProperties {
  return { '--pile': pileHeight(count) } as CSSProperties;
}

/**
 * Where the mouse is over the table, from -1 at one edge to 1 at the other: the table in
 * depth turns a little towards it. Written straight to the element, so moving the mouse
 * draws nothing again.
 */
function look(event: PointerEvent<HTMLElement>): void {
  if (event.pointerType !== 'mouse') return;
  const table = event.currentTarget;
  const box = table.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return;
  const x = ((event.clientX - box.left) / box.width) * 2 - 1;
  const y = ((event.clientY - box.top) / box.height) * 2 - 1;
  table.style.setProperty('--look-x', x.toFixed(2));
  table.style.setProperty('--look-y', y.toFixed(2));
}

function lookAway(event: PointerEvent<HTMLElement>): void {
  event.currentTarget.style.removeProperty('--look-x');
  event.currentTarget.style.removeProperty('--look-y');
}

/**
 * The table: everyone round it in seat order, with the deck and the discard pile in the
 * middle. Whoever sits next to whom here is next to them in the game, and the last seat is
 * beside the first, which is what distance is counted along. On a narrow screen the ring
 * becomes a list in the same order.
 */
export function Table({
  tiles,
  deckCount,
  discardCount,
  discardTop,
  news,
  onPick,
}: {
  tiles: SeatTile[];
  deckCount: number;
  discardCount: number;
  discardTop: CardView | null;
  /** The last thing that happened, in words. */
  news: string;
  onPick(playerId: string): void;
}) {
  const text = useBangText();
  const inDepth = useViewMode() === '3d';
  return (
    <section
      className="bang-table"
      aria-label={text.table.label}
      onPointerMove={inDepth ? look : undefined}
      onPointerLeave={inDepth ? lookAway : undefined}
    >
      {/* The room the table stands in, when it is drawn in depth. */}
      <div className="bang-room" aria-hidden="true" />
      <div className="bang-ring" data-seats={tiles.length}>
        <div className="bang-centre">
          <div className="bang-piles">
            <Tip hint={text.table.deck(deckCount)}>
              <span className="bang-pile">
                <span
                  className={deckCount > 1 ? 'bang-pile-cards stacked' : 'bang-pile-cards'}
                  style={pileStyle(deckCount)}
                >
                  {deckCount > 0 ? <CardBack /> : <span className="bang-card empty" />}
                </span>
                <span className="bang-pile-count" aria-hidden="true">
                  {deckCount}
                </span>
                <span className="sr-only">{text.table.deck(deckCount)}</span>
              </span>
            </Tip>
            <span className="bang-pile">
              <span
                className={discardCount > 1 ? 'bang-pile-cards stacked' : 'bang-pile-cards'}
                style={pileStyle(discardCount)}
              >
                {discardTop ? (
                  // A new card on the pile is a new element, so it lands rather than swaps.
                  <span key={discardTop.id} className="bang-landing">
                    <CardFace card={discardTop} />
                  </span>
                ) : (
                  <Tip hint={text.table.discardEmpty}>
                    <span className="bang-card empty" />
                  </Tip>
                )}
              </span>
              <span className="bang-pile-count" aria-hidden="true">
                {discardCount}
              </span>
              <span className="sr-only">{text.table.discard(discardCount)}</span>
            </span>
          </div>
          <p className="bang-news" aria-live="polite">
            {news}
          </p>
        </div>

        <ul className="bang-seats">
          {tiles.map((tile) => (
            <PlayerSeat key={tile.player.playerId} tile={tile} onPick={onPick} />
          ))}
        </ul>
      </div>
    </section>
  );
}
