import {
  checkFleet,
  checkPlacement,
  randomFleet,
  shipCells,
  type BanTauAction,
  type BanTauView,
  type Orientation,
  type ShipPlacement,
  type WatersView,
} from '@bgp/game-ban-tau';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { PlayerList } from '../../shared/components/PlayerList';
import { useLocale } from '../../shared/i18n/useT';
import { useSharedView } from '../shared/useSharedView';
import { playerName, type GameViewProps } from '../types';
import { BAN_TAU_TEXT, columnLabel, coordOf, type BanTauText } from './text';
import './ban-tau.css';

type Draft = (ShipPlacement | null)[];

/** The shuffle button's randomness: only the table uses it, and the server checks the result. */
const tableRandom = { int: (max: number) => Math.floor(Math.random() * max) };

const key = (row: number, col: number) => `${row},${col}`;

interface CellMarks {
  ship?: { ship: number; sunk: boolean };
  shot?: 'hit' | 'miss';
  preview?: 'ok' | 'bad';
  last?: boolean;
}

/** What to draw on each square of one seat's waters. */
function marksOf(
  view: BanTauView,
  waters: WatersView,
  ships: readonly (ShipPlacement | null)[] | null,
) {
  const marks = new Map<string, CellMarks>();
  const at = (row: number, col: number) => {
    const found = marks.get(key(row, col)) ?? {};
    marks.set(key(row, col), found);
    return found;
  };
  if (ships) {
    ships.forEach((placement, ship) => {
      if (!placement) return;
      for (const cell of shipCells(placement, view.fleet[ship] ?? 0)) {
        at(cell.row, cell.col).ship = { ship, sunk: false };
      }
    });
  } else {
    for (const ship of waters.ships) {
      for (const cell of shipCells(ship, ship.length)) {
        at(cell.row, cell.col).ship = { ship: ship.ship, sunk: ship.sunk };
      }
    }
  }
  for (const shot of waters.shots) at(shot.row, shot.col).shot = shot.hit ? 'hit' : 'miss';
  return { marks, at };
}

interface GridProps {
  view: BanTauView;
  text: BanTauText;
  title: string;
  marks: Map<string, CellMarks>;
  /** Squares that can be clicked, and what clicking does. */
  onCell?: (row: number, col: number) => void;
  canClick?: (row: number, col: number) => boolean;
  onHover?: (cell: { row: number; col: number } | null) => void;
  target?: boolean;
  footer?: ReactNode;
}

function Grid({ view, text, title, marks, onCell, canClick, onHover, target, footer }: GridProps) {
  const size = view.boardSize;
  const labels = Array.from({ length: size }, (_, index) => index);
  return (
    <section className={target ? 'bt-waters bt-target' : 'bt-waters'}>
      <h3 className="bt-title">{title}</h3>
      <div
        className="bt-grid"
        style={{ '--bt-size': size } as CSSProperties}
        onMouseLeave={() => onHover?.(null)}
      >
        <span className="bt-corner" aria-hidden="true" />
        {labels.map((col) => (
          <span key={`c${col}`} className="bt-label" aria-hidden="true">
            {columnLabel(col)}
          </span>
        ))}
        {labels.map((row) => (
          <div key={`r${row}`} className="bt-row">
            <span className="bt-label" aria-hidden="true">
              {row + 1}
            </span>
            {labels.map((col) => {
              const mark = marks.get(key(row, col)) ?? {};
              const classes = ['bt-cell'];
              if (mark.ship) classes.push('ship');
              if (mark.ship?.sunk) classes.push('sunk');
              if (mark.shot) classes.push(mark.shot);
              if (mark.preview) classes.push(`preview-${mark.preview}`);
              if (mark.last) classes.push('last');
              const clickable = onCell !== undefined && (canClick?.(row, col) ?? true);
              const said = [
                mark.ship?.sunk ? text.cellSunk : mark.ship ? text.cellShip : null,
                mark.shot === 'hit' ? text.cellHit : mark.shot === 'miss' ? text.cellMiss : null,
              ].filter(Boolean);
              return (
                <button
                  key={col}
                  type="button"
                  className={classes.join(' ')}
                  disabled={!clickable}
                  aria-label={`${text.cell(coordOf(row, col))}${said.length ? `: ${said.join(', ')}` : ''}`}
                  onClick={() => onCell?.(row, col)}
                  onMouseEnter={() => onHover?.({ row, col })}
                  onFocus={() => onHover?.({ row, col })}
                />
              );
            })}
          </div>
        ))}
      </div>
      {footer}
    </section>
  );
}

function FleetPips({ view, sunk }: { view: BanTauView; sunk: boolean[] }) {
  return (
    <ul className="bt-pips" aria-hidden="true">
      {view.fleet.map((length, ship) => (
        <li key={ship} className={sunk[ship] ? 'bt-pip sunk' : 'bt-pip'}>
          {Array.from({ length }, (_, index) => (
            <span key={index} />
          ))}
        </li>
      ))}
    </ul>
  );
}

export function BanTauGameView({
  message,
  players,
  sendAction,
  disabled,
}: GameViewProps<BanTauView, BanTauAction>) {
  const view = useSharedView(message.state);
  const text = BAN_TAU_TEXT[useLocale()];
  const me = message.viewerPlayerId ?? null;
  const mySeat = me === null ? -1 : view.playerIds.indexOf(me);
  const seated = mySeat !== -1;
  const nameOf = (playerId: string) => playerName(players, playerId);

  // The fleet being arranged, before it is sent.
  const [draft, setDraft] = useState<Draft>(() => view.fleet.map(() => null));
  const [selected, setSelected] = useState<number | null>(0);
  const [orientation, setOrientation] = useState<Orientation>('H');
  const [hover, setHover] = useState<{ row: number; col: number } | null>(null);
  const placing = view.legal.canPlace;

  useEffect(() => {
    if (!placing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'r' || event.key === 'R') {
        setOrientation((current) => (current === 'H' ? 'V' : 'H'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placing]);

  const othersOf = (except: number | null) =>
    draft.flatMap((placement, ship) =>
      placement && ship !== except ? [{ placement, length: view.fleet[ship] ?? 0 }] : [],
    );
  const nextUnplaced = (from: Draft) => {
    const index = from.findIndex((placement) => placement === null);
    return index === -1 ? null : index;
  };

  function placeAt(row: number, col: number) {
    if (selected === null) {
      // Pick up the ship on this square, to move it.
      const ship = draft.findIndex(
        (placement, index) =>
          placement !== null &&
          shipCells(placement, view.fleet[index] ?? 0).some((c) => c.row === row && c.col === col),
      );
      if (ship === -1) return;
      setOrientation(draft[ship]?.orientation ?? 'H');
      setDraft(draft.map((placement, index) => (index === ship ? null : placement)));
      setSelected(ship);
      return;
    }
    const placement = { row, col, orientation };
    const length = view.fleet[selected] ?? 0;
    if (checkPlacement(othersOf(selected), placement, length, view.boardSize) !== null) return;
    const next = draft.map((current, index) => (index === selected ? placement : current));
    setDraft(next);
    setSelected(nextUnplaced(next));
  }

  function shuffle() {
    setDraft(randomFleet(view.fleet, view.boardSize, tableRandom));
    setSelected(null);
  }

  function clear() {
    setDraft(view.fleet.map(() => null));
    setSelected(0);
  }

  const complete = draft.every((placement) => placement !== null);
  const fleetOk = complete && checkFleet(draft as ShipPlacement[], view.fleet, view.boardSize).ok;

  // ---------- What each grid shows ----------

  const enemySeat = seated ? 1 - mySeat : 1;
  const leftSeat = seated ? mySeat : 0;
  const leftWaters = view.waters[leftSeat] as WatersView;
  const rightWaters = view.waters[enemySeat] as WatersView;

  const left = marksOf(view, leftWaters, placing ? draft : null);
  if (placing && selected !== null && hover) {
    const length = view.fleet[selected] ?? 0;
    const placement = { row: hover.row, col: hover.col, orientation };
    const ok = checkPlacement(othersOf(selected), placement, length, view.boardSize) === null;
    for (const cell of shipCells(placement, length)) {
      if (cell.row < view.boardSize && cell.col < view.boardSize) {
        left.at(cell.row, cell.col).preview = ok ? 'ok' : 'bad';
      }
    }
  }
  const right = marksOf(view, rightWaters, null);
  const lastShot = view.lastShot;
  if (lastShot) {
    const shooterSeat = view.playerIds.indexOf(lastShot.playerId);
    const into = shooterSeat === leftSeat ? right : left;
    into.at(lastShot.row, lastShot.col).last = true;
  }

  const canFire = view.legal.canFire && !disabled;
  const firedAt = new Set(rightWaters.shots.map((shot) => key(shot.row, shot.col)));

  // ---------- Status ----------

  const winner = view.winnerPlayerIds[0];
  let status: string;
  if (view.phase === 'FINISHED') {
    status = winner === me ? text.youWon : text.won(nameOf(winner ?? ''));
  } else if (view.phase === 'PLACING') {
    const waitingFor = view.playerIds.filter((_, seat) => !view.ready[seat]);
    status = placing
      ? text.placeTitle
      : waitingFor.length === 1
        ? text.waitingFleet(nameOf(waitingFor[0] as string))
        : text.waitingBoth;
  } else if (view.turn.activePlayerId === me) {
    status =
      lastShot?.playerId === me && lastShot.result !== 'MISS' ? text.againTurn : text.yourTurn;
  } else {
    status = text.theirTurn(nameOf(view.turn.activePlayerId));
  }

  const afloat = (waters: WatersView) => waters.sunk.filter((sunk) => !sunk).length;

  return (
    <div className="stack ban-tau">
      <PlayerList
        players={view.playerIds.map((playerId, seat) => ({
          id: playerId,
          name: nameOf(playerId),
          isYou: playerId === me,
          isActive:
            view.phase === 'PLACING'
              ? !view.ready[seat]
              : view.phase === 'FIRING' && view.turn.activePlayerId === playerId,
          detail:
            view.phase === 'PLACING'
              ? view.ready[seat]
                ? text.fleetReady
                : text.fleetPlacing
              : `${text.hits(view.scores[seat] ?? 0)} · ${text.afloat(
                  afloat(view.waters[seat] as WatersView),
                  view.fleet.length,
                )}`,
        }))}
      />

      <p className={view.phase === 'FINISHED' ? 'bt-status bt-outcome' : 'bt-status'} role="status">
        {status}
      </p>
      {lastShot && view.phase !== 'PLACING' && (
        <p className="muted bt-last">
          {text.shot(
            nameOf(lastShot.playerId),
            coordOf(lastShot.row, lastShot.col),
            lastShot.result,
            lastShot.shipLength,
          )}
        </p>
      )}

      {placing && (
        <div className="bt-dock stack-small">
          <span className="muted hint">{text.placeHint}</span>
          <div className="row wrap">
            {view.fleet.map((length, ship) => (
              <button
                key={ship}
                type="button"
                className={[
                  'secondary bt-ship-pick',
                  selected === ship ? 'selected' : '',
                  draft[ship] ? 'placed' : '',
                ].join(' ')}
                aria-pressed={selected === ship}
                onClick={() => {
                  if (draft[ship]) {
                    setOrientation(draft[ship]?.orientation ?? orientation);
                    setDraft(draft.map((placement, index) => (index === ship ? null : placement)));
                  }
                  setSelected(ship);
                }}
              >
                <span className="bt-ship-bar" style={{ '--bt-length': length } as CSSProperties} />
                {text.shipLabel(length)}
              </button>
            ))}
          </div>
          <div className="row wrap">
            <button
              type="button"
              className="secondary"
              onClick={() => setOrientation(orientation === 'H' ? 'V' : 'H')}
            >
              {text.rotate} · {orientation === 'H' ? text.horizontal : text.vertical}
            </button>
            <button type="button" className="secondary" onClick={shuffle}>
              {text.shuffle}
            </button>
            <button type="button" className="secondary" onClick={clear}>
              {text.clear}
            </button>
            <button
              type="button"
              disabled={!fleetOk || disabled}
              onClick={() => sendAction({ type: 'PLACE_FLEET', ships: draft as ShipPlacement[] })}
            >
              {text.ready}
            </button>
          </div>
        </div>
      )}

      <div className="bt-seas">
        <Grid
          view={view}
          text={text}
          title={seated ? text.yourWaters : text.watersOf(nameOf(view.playerIds[0] ?? ''))}
          marks={left.marks}
          onCell={placing && !disabled ? placeAt : undefined}
          onHover={placing ? setHover : undefined}
          footer={view.phase !== 'PLACING' && <FleetPips view={view} sunk={leftWaters.sunk} />}
        />
        {!placing && (
          <Grid
            view={view}
            text={text}
            target={canFire}
            title={
              seated
                ? text.enemyWaters(nameOf(view.playerIds[enemySeat] ?? ''))
                : text.watersOf(nameOf(view.playerIds[1] ?? ''))
            }
            marks={right.marks}
            onCell={canFire ? (row, col) => sendAction({ type: 'FIRE', row, col }) : undefined}
            canClick={(row, col) => !firedAt.has(key(row, col))}
            footer={view.phase !== 'PLACING' && <FleetPips view={view} sunk={rightWaters.sunk} />}
          />
        )}
      </div>

      <p className="muted bt-rules">{text.rules(view.hitShootsAgain)}</p>
    </div>
  );
}
