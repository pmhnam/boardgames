import type {
  CardView,
  CrewTricksAction,
  CrewTricksView,
  PlayerView,
  SignalKind,
  TaskCondition,
  TaskView,
  TrickView,
} from '@bgp/game-crew-tricks';
import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import { seatSpots, type SeatSpot } from '../shared/seats';
import type { TurnAlertOptions } from '../shared/turnAlerts';
import { useSharedView } from '../shared/useSharedView';
import { useTurnAlerts } from '../shared/useTurnAlerts';
import { playerName, type GameViewProps } from '../types';
import { CardBack, CardFace, SuitIcon } from './art';
import { CREW_TRICKS_TEXT, TASK_TOKEN, plainTask, type CrewTricksText } from './text';
import { useShownTrick, type TrickStage } from './useShownTrick';
import './crew-tricks.css';

/** One object per language, so switching language is the only thing that restarts the alerts. */
const TURN_ALERTS: Record<Locale, TurnAlertOptions> = {
  vi: { preferenceKey: 'crew-tricks', ...CREW_TRICKS_TEXT.vi.alerts },
  en: { preferenceKey: 'crew-tricks', ...CREW_TRICKS_TEXT.en.alerts },
};

/** How far the ring of seats reaches from the middle of the table, in percent. */
const SEAT_REACH = { x: 35, y: 36 };
/** How far towards its player a card on the trick lies, as a share of the way to the seat. */
const TRICK_REACH = 0.4;

const SIGNAL_MARK: Record<SignalKind, string> = { HIGHEST: '▲', LOWEST: '▼', ONLY: '●' };
const STATUS_MARK = { OPEN: '○', DONE: '✓', FAILED: '✕' } as const;

/** Where a suit sits in the config decides its colour, so a renamed suit keeps one. */
function suitClass(view: CrewTricksView, suitId: string): string {
  if (suitId === view.trump.id) return 'crew-suit-trump';
  return `crew-suit-${view.suits.findIndex((suit) => suit.id === suitId)}`;
}

function Card({
  view,
  card,
  onClick,
  disabled,
  className = '',
  style,
}: {
  view: CrewTricksView;
  card: CardView;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const classes = `crew-card ${suitClass(view, card.suit)} ${className}`;
  const label = `${card.suit} ${card.rank}`;
  const face = <CardFace suit={card.suit} rank={card.rank} />;
  if (!onClick) {
    return (
      <span className={classes} style={style} role="img" aria-label={label}>
        {face}
      </span>
    );
  }
  return (
    <button
      type="button"
      className={classes}
      style={style}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {face}
    </button>
  );
}

/** A task's wording, with the cards and suits it names drawn rather than spelt. */
function TaskWording({ view, wording }: { view: CrewTricksView; wording: string }) {
  const parts: ReactNode[] = [];
  let from = 0;
  for (const match of wording.matchAll(TASK_TOKEN)) {
    const [token, suit = '', rank] = match;
    parts.push(wording.slice(from, match.index));
    parts.push(
      <span key={match.index} className={`crew-chip ${suitClass(view, suit)}`}>
        <SuitIcon suit={suit} />
        {rank}
      </span>,
    );
    from = match.index + token.length;
  }
  parts.push(wording.slice(from));
  return (
    <span className="crew-task-wording" aria-label={plainTask(wording)}>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </span>
  );
}

function TaskRow({
  view,
  task,
  text,
}: {
  view: CrewTricksView;
  task: TaskView;
  text: CrewTricksText;
}) {
  return (
    <li className={`crew-task ${task.status.toLowerCase()}`}>
      <span className="crew-task-mark" title={text.status[task.status]}>
        {STATUS_MARK[task.status]}
        <span className="sr-only">{text.status[task.status]}</span>
      </span>
      <TaskWording view={view} wording={text.task(task.condition)} />
    </li>
  );
}

/** Whether a task is about this card, so that a hand can show which cards a task would lean on. */
function taskNames(condition: TaskCondition, card: { suit: string; rank: number }): boolean {
  switch (condition.type) {
    case 'WIN_CARDS':
      return condition.cards.some((named) => named.suit === card.suit && named.rank === card.rank);
    case 'WIN_NO_SUIT':
      return condition.suit === card.suit;
    case 'WIN_NO_RANK':
    case 'WIN_TRICK_WITH_RANK':
      return condition.rank === card.rank;
    default:
      return false;
  }
}

/** A task about cards, as against one about how many tricks are won or which. */
function namesCards(condition: TaskCondition): boolean {
  return (
    condition.type === 'WIN_CARDS' ||
    condition.type === 'WIN_NO_SUIT' ||
    condition.type === 'WIN_NO_RANK' ||
    condition.type === 'WIN_TRICK_WITH_RANK'
  );
}

/**
 * The tasks still to be shared out. Pressing one only picks it out, and shows which cards in
 * the viewer's hand it is about; a second press on the button below takes it, so that a slip
 * of the finger never settles what a player must do for the whole match.
 */
function DraftBoard({
  view,
  text,
  hand,
  chosenId,
  onChoose,
  onTake,
  disabled,
  waitingFor,
}: {
  view: CrewTricksView;
  text: CrewTricksText;
  hand: CardView[];
  chosenId: string | null;
  onChoose: (taskId: string | null) => void;
  onTake: (taskId: string) => void;
  disabled: boolean;
  waitingFor: string;
}) {
  const legal = view.me?.legal;
  const myTurn = legal?.prompt === 'TAKE_TASK';
  const chosen = view.draftPool.find((task) => task.id === chosenId);
  const takeable = chosen !== undefined && (legal?.taskIds.includes(chosen.id) ?? false);

  let note: string;
  if (!view.me) note = text.draftWaiting(waitingFor);
  else if (!chosen) note = myTurn ? text.draftPickHint : text.draftPreviewHint(waitingFor);
  else if (!myTurn) note = text.draftWaiting(waitingFor);
  else note = takeable ? text.draftConfirmHint : text.draftNotTakeable;

  return (
    <section className={`card crew-draft${myTurn ? ' mine' : ''}`}>
      <div className="row wrap crew-draft-head">
        <strong>{text.draftTitle}</strong>
        <span className="badge">{text.draftLeft(view.draftPool.length)}</span>
      </div>
      <p className="crew-draft-help">{text.draftHelp}</p>
      <ul className="crew-pool">
        {view.draftPool.map((task) => {
          const held = hand.filter((card) => taskNames(task.condition, card));
          const open = myTurn && (legal?.taskIds.includes(task.id) ?? false);
          return (
            <li key={task.id}>
              <button
                type="button"
                className={`crew-task-pick${open ? ' takeable' : ''}`}
                aria-pressed={task.id === chosen?.id}
                disabled={!view.me}
                onClick={() => onChoose(task.id === chosen?.id ? null : task.id)}
              >
                <TaskWording view={view} wording={text.task(task.condition)} />
                <span className="crew-difficulty">{text.difficulty(task.difficulty)}</span>
                {view.me && namesCards(task.condition) && (
                  <span className="crew-pick-hand">
                    {held.length > 0 ? (
                      <>
                        {text.inHand}
                        {held.map((card) => (
                          <Card key={card.id} view={view} card={card} className="mini" />
                        ))}
                      </>
                    ) : (
                      text.notInHand
                    )}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="row wrap crew-confirm">
        <span className={`crew-confirm-note${myTurn ? ' mine' : ''}`} role="status">
          {note}
        </span>
        {view.me && (
          <button
            type="button"
            disabled={disabled || !myTurn || !takeable}
            onClick={() => chosen && onTake(chosen.id)}
          >
            {text.takeTask}
          </button>
        )}
      </div>
    </section>
  );
}

function at(spot: SeatSpot): CSSProperties {
  return { left: `${spot.x}%`, top: `${spot.y}%` };
}

function Seat({
  view,
  player,
  name,
  isYou,
  spot,
  text,
}: {
  view: CrewTricksView;
  player: PlayerView;
  name: string;
  isYou: boolean;
  spot: SeatSpot;
  text: CrewTricksText;
}) {
  const active = view.currentPlayerId === player.playerId;
  const done = player.tasks.filter((task) => task.status === 'DONE').length;
  return (
    <div className={`crew-seat${active ? ' active' : ''}${isYou ? ' you' : ''}`} style={at(spot)}>
      <div className="crew-seat-name">
        {player.isCaptain && (
          <span className="crew-captain" title={text.captain}>
            <SuitIcon suit={view.trump.id} />
            <span className="sr-only">{text.captain}</span>
          </span>
        )}
        <strong>{name}</strong>
        {isYou && <span className="crew-seat-you">({text.you})</span>}
      </div>
      <div className="crew-seat-meta">
        <span title={text.cards(player.handCount)}>
          <CardBack className="crew-back-icon" />
          {player.handCount}
        </span>
        <span>{text.tricksWon(player.tricksWon)}</span>
      </div>
      {player.tasks.length > 0 && (
        <div className="crew-seat-tasks" title={text.tasksDone(done, player.tasks.length)}>
          {player.tasks.map((task) => (
            <span key={task.id} className={`crew-dot ${task.status.toLowerCase()}`} />
          ))}
          <span className="sr-only">{text.tasksDone(done, player.tasks.length)}</span>
        </div>
      )}
      {player.signal && (
        <div className={`crew-signal${player.signal.inHand ? '' : ' spent'}`}>
          <Card view={view} card={player.signal.card} className="mini" />
          <span>
            {SIGNAL_MARK[player.signal.kind]} {text.signalKind[player.signal.kind]}
          </span>
        </div>
      )}
    </div>
  );
}

/** The trick in the middle of the table: each card lies towards the seat it came from. */
function TrickOnTable({
  view,
  trick,
  stage,
  spots,
}: {
  view: CrewTricksView;
  trick: TrickView;
  stage: TrickStage;
  spots: Map<string, SeatSpot>;
}) {
  const winner = trick.winnerId === null ? undefined : spots.get(trick.winnerId);
  return (
    <>
      {trick.plays.map((entry) => {
        const seat = spots.get(entry.playerId) ?? { x: 50, y: 50 };
        const lie = {
          x: 50 + (seat.x - 50) * TRICK_REACH,
          y: 50 + (seat.y - 50) * TRICK_REACH,
        };
        // A swept trick slides to whoever won it; until then a card lies where it was played.
        const spot = stage === 'swept' && winner ? winner : lie;
        const style = {
          ...at(spot),
          '--from-x': `${seat.x - lie.x}cqw`,
          '--from-y': `${seat.y - lie.y}cqh`,
        } as CSSProperties;
        const won = stage !== 'live' && entry.playerId === trick.winnerId;
        return (
          <Card
            key={entry.card.id}
            view={view}
            card={entry.card}
            className={`on-table ${stage}${won ? ' winner' : ''}`}
            style={style}
          />
        );
      })}
    </>
  );
}

function Outcome({
  view,
  text,
  nameOf,
}: {
  view: CrewTricksView;
  text: CrewTricksText;
  nameOf: (playerId: string) => string;
}) {
  if (!view.outcome) return null;
  if (view.outcome.result === 'WON') {
    return (
      <section className="crew-outcome won" role="status">
        <strong>{text.won}</strong>
        <span>{text.wonDetail}</span>
      </section>
    );
  }
  const failedId = view.outcome.failedTaskId;
  const holder = view.players.find((player) => player.tasks.some((task) => task.id === failedId));
  const failed = holder?.tasks.find((task) => task.id === failedId);
  const failure = view.outcome.failure;
  // A captain measured against the captain: there is no rival to name.
  const selfRival =
    (failure?.type === 'CANNOT_PASS' || failure?.type === 'CANNOT_STAY_BELOW') &&
    failure.rivalId === holder?.playerId;
  return (
    <section className="crew-outcome lost" role="status">
      <strong>{text.lost}</strong>
      {holder && failed && (
        <span>
          {text.lostTask(nameOf(holder.playerId))}{' '}
          <TaskWording view={view} wording={text.task(failed.condition)} />
        </span>
      )}
      {holder && failure && !selfRival && (
        <span>
          <TaskWording
            view={view}
            wording={text.lostWhy(failure, nameOf(holder.playerId), nameOf)}
          />
        </span>
      )}
      <span className="crew-outcome-when">
        {view.tricks.length > 0 ? text.lostAtTrick(view.tricks.length) : text.lostAtDraft}
      </span>
    </section>
  );
}

export function CrewTricksGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<CrewTricksView, CrewTricksAction>) {
  const view = useSharedView(message.state);
  const locale = useLocale();
  const text = CREW_TRICKS_TEXT[locale];
  const [signalling, setSignalling] = useState(false);
  const [chosenTaskId, setChosenTaskId] = useState<string | null>(null);
  const shown = useShownTrick(view);

  const nameOf = (playerId: string) => playerName(players, playerId);
  const me = view.me;
  const legal = me?.legal;
  const current = view.currentPlayerId;
  const canSignal = (legal?.signalCardIds.length ?? 0) > 0;
  const picking = signalling && canSignal;
  const mine = view.players.find((player) => player.playerId === me?.playerId);

  const alerts = useTurnAlerts(
    {
      gameId: message.gameId,
      playerId: me?.playerId ?? null,
      // Every card played and every task taken is a new turn for somebody.
      number: view.tricks.length * 8 + view.trick.plays.length + (64 - view.draftPool.length) * 64,
      mine: message.status === 'playing' && (legal?.prompt ?? null) !== null,
    },
    TURN_ALERTS[locale],
  );

  const viewerIndex = view.players.findIndex((player) => player.playerId === me?.playerId);
  const ring = seatSpots(view.players.length, viewerIndex, SEAT_REACH);
  const spots = new Map(
    view.players.map((player, index) => [player.playerId, ring[index] ?? { x: 50, y: 50 }]),
  );

  const suitOrder = [...view.suits.map((suit) => suit.id), view.trump.id];
  const hand = [...(me?.hand ?? [])].sort(
    (a, b) => suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit) || a.rank - b.rank,
  );

  let status: string | null = null;
  if (view.outcome) status = null;
  else if (current !== null && view.phase === 'DRAFT') {
    status =
      legal?.prompt === 'TAKE_TASK' ? text.draftYourTurn : text.draftWaiting(nameOf(current));
  } else if (current !== null) {
    status = legal?.prompt === 'PLAY_CARD' ? text.yourTurn : text.waiting(nameOf(current));
  }
  const myTurn = (legal?.prompt ?? null) !== null && !view.outcome;
  const drafting = view.phase === 'DRAFT';
  const chosenTask = drafting ? view.draftPool.find((task) => task.id === chosenTaskId) : undefined;

  // Tasks are listed in seat order, starting from whoever is watching.
  const first = Math.max(0, viewerIndex);
  const taskOrder = [...view.players.slice(first), ...view.players.slice(0, first)];

  return (
    <div className="stack crew-tricks">
      <div className="row wrap crew-bar">
        <span className="badge">{text.mission(view.mission.difficulty)}</span>
        {view.phase !== 'DRAFT' && (
          <span className="badge">
            {text.trick(Math.min(view.tricks.length + 1, view.trickCount), view.trickCount)}
          </span>
        )}
        <span className="badge crew-trump-badge" title={text.trumpBeats}>
          <span className="crew-suit-trump-ink">
            <SuitIcon suit={view.trump.id} />
          </span>
          <span aria-hidden="true">&gt;</span>
          <span className="sr-only">{text.trumpBeats}</span>
          {view.suits.map((suit) => (
            <span key={suit.id} className={suitClass(view, suit.id)}>
              <SuitIcon suit={suit.id} />
            </span>
          ))}
        </span>
        {status && !(drafting && me) && (
          <strong className={myTurn ? 'crew-status mine' : 'crew-status'} role="status">
            {status}
          </strong>
        )}
        {me && (
          <button
            type="button"
            className="secondary crew-sound"
            aria-pressed={alerts.sound}
            onClick={alerts.toggleSound}
          >
            {alerts.sound ? text.soundOn : text.soundOff}
          </button>
        )}
      </div>

      <Outcome view={view} text={text} nameOf={nameOf} />

      {!drafting && (
        <div className={`crew-table crew-seats-${view.players.length}`}>
          <div className="crew-felt" />
          {view.players.map((player) => (
            <Seat
              key={player.playerId}
              view={view}
              player={player}
              name={nameOf(player.playerId)}
              isYou={player.playerId === message.viewerPlayerId}
              spot={spots.get(player.playerId) ?? { x: 50, y: 50 }}
              text={text}
            />
          ))}
          <TrickOnTable view={view} trick={shown.trick} stage={shown.stage} spots={spots} />
        </div>
      )}

      {me ? (
        <section className={`card crew-hand-panel${myTurn && !drafting ? ' mine' : ''}`}>
          <div className="row wrap">
            <strong>{text.yourHand}</strong>
            {view.phase === 'PLAYING' &&
              (mine?.signal ? (
                <span className="muted">{text.signalUsed}</span>
              ) : (
                <button
                  type="button"
                  className="secondary"
                  aria-pressed={picking}
                  disabled={disabled || !canSignal}
                  onClick={() => setSignalling(!picking)}
                >
                  {picking ? text.signalCancel : text.signal}
                </button>
              ))}
          </div>
          {picking && (
            <p className="crew-signal-help">
              <strong>{text.signalPick}</strong> {text.signalHelp}
            </p>
          )}
          <div
            className={`crew-hand${picking ? ' picking' : ''}`}
            style={{ '--n': Math.max(2, hand.length) } as CSSProperties}
          >
            {hand.map((card) => {
              const allowed = picking
                ? legal?.signalCardIds.includes(card.id)
                : legal?.cardIds.includes(card.id);
              if (drafting) {
                // Nothing is played yet: the hand is there to be read against the tasks.
                const named = chosenTask ? taskNames(chosenTask.condition, card) : false;
                return (
                  <Card
                    key={card.id}
                    view={view}
                    card={card}
                    className={chosenTask ? (named ? 'related' : 'dimmed') : ''}
                  />
                );
              }
              return (
                <Card
                  key={card.id}
                  view={view}
                  card={card}
                  className={allowed ? 'playable' : ''}
                  disabled={disabled || !allowed}
                  onClick={() => {
                    sendAction({ type: picking ? 'SIGNAL' : 'PLAY_CARD', cardId: card.id });
                    setSignalling(false);
                  }}
                />
              );
            })}
          </div>
        </section>
      ) : (
        <p className="muted">{text.spectating}</p>
      )}

      {drafting && (
        <DraftBoard
          view={view}
          text={text}
          hand={hand}
          chosenId={chosenTaskId}
          onChoose={setChosenTaskId}
          onTake={(taskId) => {
            sendAction({ type: 'TAKE_TASK', taskId });
            setChosenTaskId(null);
          }}
          disabled={disabled ?? false}
          waitingFor={current === null ? '' : nameOf(current)}
        />
      )}

      <section className="card">
        <strong>{text.tasksTitle}</strong>
        <div className={`crew-task-board${drafting ? ' drafting' : ''}`}>
          {taskOrder.map((player) => {
            const choosing = drafting && player.playerId === current;
            return (
              <div
                key={player.playerId}
                className={`crew-task-group${choosing ? ' choosing' : ''}`}
              >
                <span className="crew-task-owner">
                  {player.isCaptain && (
                    <span className="crew-captain" title={text.captain}>
                      <SuitIcon suit={view.trump.id} />
                      <span className="sr-only">{text.captain}</span>
                    </span>
                  )}
                  {nameOf(player.playerId)}
                  {player.playerId === me?.playerId && <span className="muted"> ({text.you})</span>}
                  {choosing && <span className="badge crew-choosing">{text.choosing}</span>}
                </span>
                {player.tasks.length > 0 ? (
                  <ul>
                    {player.tasks.map((task) => (
                      <TaskRow key={task.id} view={view} task={task} text={text} />
                    ))}
                  </ul>
                ) : (
                  <span className="muted">{text.noTasks}</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {view.tricks.length > 0 && (
        <details className="card crew-history">
          <summary>{text.history(view.tricks.length)}</summary>
          <ol>
            {view.tricks.map((trick, index) => (
              <li key={index}>
                <span className="muted">{text.trickNumber(index + 1)}</span>
                <span className="crew-history-cards">
                  {trick.plays.map((entry) => (
                    <Card
                      key={entry.card.id}
                      view={view}
                      card={entry.card}
                      className={`mini${entry.playerId === trick.winnerId ? ' winner' : ''}`}
                    />
                  ))}
                </span>
                <span>{text.wonBy(nameOf(trick.winnerId ?? ''))}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
