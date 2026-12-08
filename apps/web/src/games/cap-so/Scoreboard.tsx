import type { CapSoView } from '@bgp/game-cap-so';
import type { CapSoText } from './text';

/** Each seat's colour, by seat order. */
const SEAT_CLASSES = ['cap-seat-0', 'cap-seat-1', 'cap-seat-2', 'cap-seat-3'];

export function seatClass(view: CapSoView, playerId: string): string {
  return SEAT_CLASSES[view.playerIds.indexOf(playerId)] ?? 'cap-seat-0';
}

interface ScoreProps {
  view: CapSoView;
  viewerId: string | null;
  nameOf(playerId: string): string;
  text: CapSoText;
}

/** The players while the match goes on: who is to move, and a +1 for whoever just paired. */
export function Scoreboard({ view, viewerId, nameOf, text }: ScoreProps) {
  const lastMove = view.lastMove;
  return (
    <ol className="cap-scores">
      {view.playerIds.map((playerId) => {
        const active = view.activePlayerId === playerId;
        const justScored = lastMove?.kind === 'PAIR' && lastMove.playerId === playerId;
        return (
          <li
            key={playerId}
            className={[
              'cap-score',
              seatClass(view, playerId),
              active ? 'active' : '',
              playerId === viewerId ? 'me' : '',
            ].join(' ')}
            aria-current={active ? 'true' : undefined}
          >
            <span className="cap-dot" aria-hidden="true" />
            <span className="cap-name">
              {nameOf(playerId)}
              {playerId === viewerId && <span className="cap-you"> ({text.you})</span>}
            </span>
            {active && <span className="cap-to-move">{text.toMove}</span>}
            <strong className="cap-points">
              <span className="cap-points-number" aria-hidden="true">
                {view.scores[playerId] ?? 0}
              </span>
              <span className="sr-only">{text.pairs(view.scores[playerId] ?? 0)}</span>
              {justScored && (
                <span key={view.moveCount} className="cap-plus" aria-hidden="true">
                  +1
                </span>
              )}
            </strong>
          </li>
        );
      })}
    </ol>
  );
}

/** The match is over: everyone ranked by pairs, the winners first. */
export function FinalScores({ view, viewerId, nameOf, text }: ScoreProps) {
  const ranked = [...view.playerIds].sort((x, y) => (view.scores[y] ?? 0) - (view.scores[x] ?? 0));
  const winners = view.winnerPlayerIds.map(nameOf).join(', ');
  return (
    <section className="cap-outcome" role="status" aria-label={text.finalScores}>
      <h3 className="cap-outcome-title">
        {view.winnerPlayerIds.length > 1 ? text.tie(winners) : text.winner(winners)}
      </h3>
      <ol className="cap-ranking">
        {ranked.map((playerId) => {
          const won = view.winnerPlayerIds.includes(playerId);
          return (
            <li
              key={playerId}
              className={['cap-rank', seatClass(view, playerId), won ? 'winner' : ''].join(' ')}
            >
              <span className="cap-medal" aria-hidden="true">
                {won ? '🥇' : ''}
              </span>
              <span className="cap-dot" aria-hidden="true" />
              <span className="cap-name">
                {nameOf(playerId)}
                {playerId === viewerId && <span className="cap-you"> ({text.you})</span>}
              </span>
              <strong className="cap-points">{text.pairs(view.scores[playerId] ?? 0)}</strong>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
