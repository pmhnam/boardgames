import type { CSSProperties } from 'react';

const PIECES = 30;

/** Where each scrap ends up, worked out once: the same burst every time, and no dice rolled. */
const SCRAPS = Array.from({ length: PIECES }, (_, index) => {
  const angle = ((index / PIECES) * 360 + (index % 3) * 11) * (Math.PI / 180);
  const reach = 6 + ((index * 37) % 8);
  return {
    '--dx': `${(Math.cos(angle) * reach).toFixed(2)}rem`,
    // Thrown up and out, and then it falls.
    '--dy': `${(Math.sin(angle) * reach * 0.7 + 2.5).toFixed(2)}rem`,
    '--hue': (index * 47) % 360,
    '--spin': `${(index % 2 === 0 ? 1 : -1) * (300 + index * 24)}deg`,
    '--delay': `${(index % 6) * 25}ms`,
  } as CSSProperties;
});

/**
 * A burst of paper for the moment the table is ready to play. Decoration: the words on the
 * table say the same. Mount it with a new key to throw it again; it is not drawn at all for
 * someone who asked for less motion.
 */
export function Confetti() {
  return (
    <span className="confetti" aria-hidden="true">
      {SCRAPS.map((style, index) => (
        <i key={index} style={style} />
      ))}
    </span>
  );
}
