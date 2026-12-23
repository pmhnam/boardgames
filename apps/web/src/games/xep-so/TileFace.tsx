import type { XepSoSuit, XepSoTile } from '@bgp/game-xep-so';
import type { ReactNode } from 'react';
import type { XepSoText } from './text';

/** Each suit has a shape of its own as well as a colour, so either is enough to tell it by. */
const SUIT_ART: Record<XepSoSuit, ReactNode> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="5" />
      <path
        d="M12 1.5v3.5M12 19v3.5M1.5 12H5M19 12h3.5M4.6 4.6 7 7M17 17l2.4 2.4M19.4 4.6 17 7M7 17l-2.4 2.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </>
  ),
  leaf: (
    <path d="M20.5 3.5C10 3 4 8.5 4 15c0 1.5.3 2.8.8 4L3 21l1.5 1 2-2.2C16 22 22 15 20.5 3.5Z" />
  ),
  wave: (
    <path
      d="M2 8.5c3.3-4 6.7-4 10 0s6.7 4 10 0M2 16c3.3-4 6.7-4 10 0s6.7 4 10 0"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="round"
    />
  ),
  plum: (
    <>
      <circle cx="12" cy="6" r="4.2" />
      <circle cx="17.8" cy="10.3" r="4.2" />
      <circle cx="15.6" cy="17.1" r="4.2" />
      <circle cx="8.4" cy="17.1" r="4.2" />
      <circle cx="6.2" cy="10.3" r="4.2" />
    </>
  ),
};

export function tileLabel(tile: XepSoTile, text: XepSoText, standsFor?: number): string {
  if (tile.suit !== null) return text.tile(tile.value, text.suit[tile.suit]);
  return standsFor === undefined ? text.wild : text.wildAs(standsFor);
}

/** What is printed on a tile. The tile itself, a button or not, is whatever holds this. */
export function TileFace({ tile, standsFor }: { tile: XepSoTile; standsFor?: number }) {
  if (tile.suit === null) {
    return (
      <>
        <svg className="xs-star" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m12 1.8 3 6.7 7.3.8-5.4 4.9 1.5 7.2L12 17.7l-6.4 3.7 1.5-7.2L1.7 9.3 9 8.5Z" />
        </svg>
        {standsFor !== undefined && (
          <span className="xs-stands" aria-hidden="true">
            {standsFor}
          </span>
        )}
      </>
    );
  }
  return (
    <>
      <span className="xs-value" aria-hidden="true">
        {tile.value}
      </span>
      <svg className="xs-suit" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {SUIT_ART[tile.suit]}
      </svg>
    </>
  );
}
