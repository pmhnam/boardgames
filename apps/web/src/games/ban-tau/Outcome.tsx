import type { BanTauView, WatersView } from '@bgp/game-ban-tau';
import { shotStats } from './board-geometry';
import type { BanTauText } from './text';

interface OutcomeProps {
  view: BanTauView;
  me: string | null;
  nameOf(playerId: string): string;
  text: BanTauText;
}

/** The battle is over: who won, and how each side shot. */
export function Outcome({ view, me, nameOf, text }: OutcomeProps) {
  const winner = view.winnerPlayerIds[0] ?? '';
  const seated = me !== null && view.playerIds.includes(me);
  const title = winner === me ? text.youWon : seated ? text.youLost : text.won(nameOf(winner));
  const ranked = [...view.playerIds].sort((x, y) => Number(y === winner) - Number(x === winner));
  return (
    <section
      className={winner === me ? 'bt-outcome won' : 'bt-outcome'}
      role="status"
      aria-label={text.finalTitle}
    >
      <h3 className="bt-outcome-title">{title}</h3>
      <ol className="bt-outcome-cards">
        {ranked.map((playerId) => {
          const seat = view.playerIds.indexOf(playerId);
          // How this player shot: the shots they put into the other's waters.
          const stats = shotStats(view.waters[1 - seat] as WatersView);
          return (
            <li key={playerId} className={playerId === winner ? 'bt-card winner' : 'bt-card'}>
              <div className="bt-card-name">
                <span aria-hidden="true">{playerId === winner ? '🏆' : '⚓'}</span>
                <strong>{nameOf(playerId)}</strong>
                {playerId === me && <span className="bt-you">({text.you})</span>}
              </div>
              <dl className="bt-stats">
                <div>
                  <dt>{text.statShots}</dt>
                  <dd>{stats.shots}</dd>
                </div>
                <div>
                  <dt>{text.statHits}</dt>
                  <dd>{stats.hits}</dd>
                </div>
                <div>
                  <dt>{text.statAccuracy}</dt>
                  <dd>{stats.accuracy}%</dd>
                </div>
                <div>
                  <dt>{text.statSunk}</dt>
                  <dd>
                    {stats.sunk}/{view.fleet.length}
                  </dd>
                </div>
              </dl>
            </li>
          );
        })}
      </ol>
      <p className="bt-outcome-note">{text.revealNote}</p>
    </section>
  );
}
