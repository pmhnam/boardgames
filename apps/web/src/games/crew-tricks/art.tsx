import type { ReactNode } from 'react';

/**
 * The game's artwork, drawn here as vector shapes so it needs no image files. Every suit has
 * a shape of its own as well as a colour, so the two never have to be told apart by colour
 * alone. Icons are drawn on a 24 by 24 grid in the current text colour.
 */
const SUIT_SHAPE: Record<string, ReactNode> = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4.6" />
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3" />
        <path d="M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M19.2 4.8l-2.1 2.1M6.9 17.1l-2.1 2.1" />
      </g>
    </>
  ),
  leaf: (
    <>
      <path d="M4 20C3.4 10.5 9 3.6 20.4 3.6 20.8 14.6 14 20.6 4 20Z" />
      <path
        d="M4.6 19.4 15 9M9 15l-.4-4.2M12 12l4 .4"
        fill="none"
        stroke="var(--crew-paper)"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </>
  ),
  wave: (
    <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <path d="M2.5 8.2c3.2-3.6 6.3-3.6 9.5 0s6.3 3.6 9.5 0" />
      <path d="M2.5 13.6c3.2-3.6 6.3-3.6 9.5 0s6.3 3.6 9.5 0" />
      <path d="M2.5 19c3.2-3.6 6.3-3.6 9.5 0s6.3 3.6 9.5 0" />
    </g>
  ),
  ember: (
    <>
      <path d="M12.6 1.6c.6 4.4 6.2 6.4 6.2 12.4a6.8 6.8 0 0 1-13.6 0c0-3.2 2-4.6 2.4-7.4 1.8.8 2.8 2 3 3.6 1.4-2 2.2-4.8 2-8.6Z" />
      <path
        d="M12 21.2a3.3 3.3 0 0 1-3.3-3.3c0-2 1.7-2.8 3.3-5.3 1.6 2.5 3.3 3.3 3.3 5.3a3.3 3.3 0 0 1-3.3 3.3Z"
        fill="var(--crew-paper)"
        fillOpacity="0.55"
      />
    </>
  ),
  star: <path d="M12 1.6l3 6.9 7.4.7-5.6 5 1.7 7.3L12 17.6l-6.5 3.9 1.7-7.3-5.6-5 7.4-.7Z" />,
};

/** A suit the default artwork does not know: its initial in a ring. */
function initialShape(suitId: string): ReactNode {
  return (
    <>
      <circle cx="12" cy="12" r="9.6" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <text x="12" y="16.6" textAnchor="middle" fontSize="12.5" fontWeight="800">
        {suitId.slice(0, 1).toUpperCase()}
      </text>
    </>
  );
}

function suitShape(suitId: string): ReactNode {
  return SUIT_SHAPE[suitId] ?? initialShape(suitId);
}

export function SuitIcon({ suit, className }: { suit: string; className?: string }) {
  return (
    <svg
      className={className ?? 'crew-suit-icon'}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {suitShape(suit)}
    </svg>
  );
}

/** The face of a card: its rank in two corners, its suit in a medallion in the middle. */
export function CardFace({ suit, rank }: { suit: string; rank: number }) {
  const corner = (
    <>
      <text x="7" y="19.5" fontSize="16" fontWeight="800">
        {rank}
      </text>
      <g transform="translate(7 23) scale(0.44)">{suitShape(suit)}</g>
    </>
  );
  return (
    <svg className="crew-card-art" viewBox="0 0 60 84" fill="currentColor" aria-hidden="true">
      <rect
        x="1.25"
        y="1.25"
        width="57.5"
        height="81.5"
        rx="6.5"
        fill="var(--crew-paper)"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <rect
        x="5.5"
        y="5.5"
        width="49"
        height="73"
        rx="3.5"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.22"
      />
      <circle cx="30" cy="42" r="15.5" fillOpacity="0.13" />
      <circle cx="30" cy="42" r="15.5" fill="none" stroke="currentColor" strokeOpacity="0.3" />
      <g transform="translate(19 31) scale(0.92)">{suitShape(suit)}</g>
      {corner}
      <g transform="rotate(180 30 42)">{corner}</g>
    </svg>
  );
}

/** A card seen from behind: every hand but your own. */
export function CardBack({ className }: { className?: string }) {
  return (
    <svg className={className ?? 'crew-card-art'} viewBox="0 0 60 84" aria-hidden="true">
      <rect x="1.25" y="1.25" width="57.5" height="81.5" rx="6.5" fill="var(--crew-back)" />
      <rect
        x="5.5"
        y="5.5"
        width="49"
        height="73"
        rx="3.5"
        fill="none"
        stroke="var(--crew-back-ink)"
        strokeOpacity="0.55"
      />
      <g fill="none" stroke="var(--crew-back-ink)" strokeWidth="1.6" strokeOpacity="0.8">
        <ellipse cx="30" cy="42" rx="9" ry="24" />
        <ellipse cx="30" cy="42" rx="24" ry="9" transform="rotate(35 30 42)" />
        <ellipse cx="30" cy="42" rx="24" ry="9" transform="rotate(-35 30 42)" />
      </g>
      <circle cx="30" cy="42" r="3.4" fill="var(--crew-back-ink)" />
    </svg>
  );
}
