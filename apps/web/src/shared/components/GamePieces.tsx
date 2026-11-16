import './game-pieces.css';

/*
 * A handful of game pieces drifting over a dark panel: cards, a die, meeples, a tile, a gem.
 * Decoration only. Each is placed and moved by the stylesheet; the colours are the pieces' own
 * and do not follow the theme, since the panel behind them is dark in both.
 */

const MEEPLE =
  'M50 6c-9.5 0-17 7-17 15.5 0 3.5 1.3 6.7 3.5 9.2C21.5 34.5 7 42.5 7 52.5c0 6.5 6.5 9 15 9 3.8 0 7.5-.7 10.5-1.7C30.5 71.5 23 81 15.5 90c-2.3 2.8-.3 7 3.4 7h19.6c2 0 3.8-1.1 4.7-2.9L50 80.5l6.8 13.6c.9 1.8 2.7 2.9 4.7 2.9h19.6c3.7 0 5.7-4.2 3.4-7C77 81 69.5 71.5 67.5 59.8c3 1 6.7 1.7 10.5 1.7 8.5 0 15-2.5 15-9 0-10-14.5-18-29.5-21.8 2.2-2.5 3.5-5.7 3.5-9.2C67 13 59.5 6 50 6z';

function Card({ className, suit }: { className: string; suit: 'diamond' | 'crown' }) {
  return (
    <svg className={`piece ${className}`} viewBox="0 0 70 96" aria-hidden="true">
      <rect className="piece-card-face" x="2" y="2" width="66" height="92" rx="10" />
      {suit === 'diamond' ? (
        <>
          <path className="piece-card-suit" d="M35 24l16 24-16 24-16-24z" />
          <path className="piece-card-shine" d="M35 24l16 24H19z" />
          <circle className="piece-card-suit" cx="13" cy="13" r="3.5" />
          <circle className="piece-card-suit" cx="57" cy="83" r="3.5" />
        </>
      ) : (
        <>
          <rect className="piece-card-back" x="8" y="8" width="54" height="80" rx="6" />
          <path className="piece-card-crest" d="M21 40l8 7 6-11 6 11 8-7-3 18H24zM24 61h22v4H24z" />
        </>
      )}
    </svg>
  );
}

export function GamePieces() {
  return (
    <div className="game-pieces" aria-hidden="true">
      <span className="game-pieces-glow" />

      <svg className="piece piece-hex" viewBox="0 0 100 100">
        <path className="piece-hex-face" d="M50 4l40 23v46L50 96 10 73V27z" />
        <path className="piece-hex-rim" d="M50 15l30.5 17.5v35L50 85 19.5 67.5v-35z" />
        <path className="piece-hex-tree" d="M50 30l13 19h-7l10 14H34l10-14h-7zM47 63h6v9h-6z" />
      </svg>

      <Card className="piece-card back" suit="crown" />
      <Card className="piece-card front" suit="diamond" />

      <svg className="piece piece-meeple small" viewBox="0 0 100 100">
        <path d={MEEPLE} />
      </svg>
      <svg className="piece piece-meeple" viewBox="0 0 100 100">
        <path d={MEEPLE} />
        <path className="piece-meeple-shine" d="M38 20c1-6 6-10 12-10" />
      </svg>

      <svg className="piece piece-die" viewBox="0 0 64 64">
        <rect className="piece-die-face" x="3" y="3" width="58" height="58" rx="15" />
        <path
          className="piece-die-shine"
          d="M18 3h28a15 15 0 0 1 15 15v6C45 16 19 16 3 24v-6A15 15 0 0 1 18 3z"
        />
        <circle cx="19" cy="19" r="5.2" />
        <circle cx="45" cy="19" r="5.2" />
        <circle cx="32" cy="32" r="5.2" />
        <circle cx="19" cy="45" r="5.2" />
        <circle cx="45" cy="45" r="5.2" />
      </svg>

      <svg className="piece piece-gem" viewBox="0 0 64 60">
        <path className="piece-gem-body" d="M16 4h32l14 18-30 34L2 22z" />
        <path className="piece-gem-top" d="M16 4h32l-8 18H24z" />
        <path className="piece-gem-side" d="M2 22h22l8 34zM62 22H40l-8 34z" />
      </svg>

      <svg className="piece piece-coin" viewBox="0 0 64 64">
        <circle className="piece-coin-face" cx="32" cy="32" r="29" />
        <circle className="piece-coin-rim" cx="32" cy="32" r="21.5" />
        <path
          className="piece-coin-star"
          d="M32 19l3.9 8 8.8 1.2-6.4 6.1 1.6 8.7L32 38.8 24.1 43l1.6-8.7-6.4-6.1 8.8-1.2z"
        />
      </svg>

      <span className="piece-spark one" />
      <span className="piece-spark two" />
      <span className="piece-spark three" />
    </div>
  );
}
