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
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { PlayerList } from '../../shared/components/PlayerList';
import { useLocale } from '../../shared/i18n/useT';
import { useSharedView } from '../shared/useSharedView';
import { playerName, type GameViewProps } from '../types';
import {
  bowFromGrab,
  grabOffset,
  justSunkShip,
  shotsFired,
  squareOf,
  turned,
  type Square,
} from './board-geometry';
import { FleetTray } from './FleetTray';
import { Grid, squareKey, type CellMarks, type DrawnShip, type ShipLook } from './Grid';
import { Outcome } from './Outcome';
import { BAN_TAU_TEXT, coordOf } from './text';
import './ban-tau.css';

type Draft = (ShipPlacement | null)[];

/** The shuffle button's randomness: only the table uses it, and the server checks the result. */
const tableRandom = { int: (max: number) => Math.floor(Math.random() * max) };

/** How far a press has to travel before it is a drag rather than a tap. */
const DRAG_THRESHOLD_PX = 6;
/** How long a ship that cannot turn shakes. */
const SHAKE_MS = 420;

interface Drag {
  ship: number;
  /** How many squares from the bow the ship was taken hold of. */
  grab: number;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
  /** The square of the sea under the pointer, if any. */
  over: Square | null;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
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
  const size = view.boardSize;

  // ---------- Hiding the fleet ----------

  const [draft, setDraft] = useState<Draft>(() => view.fleet.map(() => null));
  const [selected, setSelected] = useState<number | null>(0);
  const [orientation, setOrientation] = useState<Orientation>('H');
  const [hover, setHover] = useState<Square | null>(null);
  const [shake, setShake] = useState<{ ship: number; key: number } | null>(null);
  const placing = view.legal.canPlace;
  const [rulesOpen, setRulesOpen] = useState(view.phase === 'PLACING');

  const orientationRef = useRef(orientation);
  orientationRef.current = orientation;
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDragState] = useState<Drag | null>(null);
  const setDrag = (next: Drag | null) => {
    dragRef.current = next;
    setDragState(next);
  };
  /** A drag ends with a click on whatever it was dropped on; that click is not a tap. */
  const swallowClick = useRef(false);

  useEffect(() => {
    if (!placing) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      if (event.key === 'r' || event.key === 'R') {
        setOrientation((current) => (current === 'H' ? 'V' : 'H'));
      } else if (event.key === 'Escape') {
        setSelected(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placing]);

  useEffect(() => {
    if (shake === null) return;
    const timer = setTimeout(() => setShake(null), SHAKE_MS);
    return () => clearTimeout(timer);
  }, [shake]);

  const othersOf = (except: number | null, from: Draft = draft) =>
    from.flatMap((placement, ship) =>
      placement && ship !== except ? [{ placement, length: view.fleet[ship] ?? 0 }] : [],
    );
  const nextUnplaced = (from: Draft) => {
    const index = from.findIndex((placement) => placement === null);
    return index === -1 ? null : index;
  };
  const fits = (ship: number, placement: ShipPlacement) =>
    checkPlacement(othersOf(ship), placement, view.fleet[ship] ?? 0, size) === null;
  const shipOn = (square: Square) =>
    draft.findIndex(
      (placement, ship) =>
        placement !== null && grabOffset(placement, view.fleet[ship] ?? 0, square) !== null,
    );

  /** Put `ship` at `placement` if it fits there; the choice moves on to the next ship to hide. */
  function putShip(ship: number, placement: ShipPlacement): boolean {
    if (!fits(ship, placement)) return false;
    const next = draft.map((current, index) => (index === ship ? placement : current));
    setDraft(next);
    if (selected === null || selected === ship || next[selected] !== null) {
      setSelected(nextUnplaced(next));
    }
    return true;
  }

  function tapSquare(row: number, col: number) {
    if (swallowClick.current) return;
    const onShip = shipOn({ row, col });
    if (onShip !== -1) {
      // A tap on a hidden ship turns it about its bow, if it has room to.
      const placement = draft[onShip] as ShipPlacement;
      const next = turned(placement);
      if (fits(onShip, next)) {
        setDraft(draft.map((current, index) => (index === onShip ? next : current)));
      } else {
        setShake((last) => ({ ship: onShip, key: (last?.key ?? 0) + 1 }));
      }
      return;
    }
    if (selected !== null) putShip(selected, { row, col, orientation });
  }

  function pickFromTray(ship: number) {
    if (swallowClick.current) return;
    if (draft[ship]) {
      setOrientation(draft[ship]?.orientation ?? orientation);
      setDraft(draft.map((placement, index) => (index === ship ? null : placement)));
    }
    setSelected(ship);
  }

  function startDrag(ship: number, grab: number, event: ReactPointerEvent<HTMLElement>) {
    if (!placing || disabled || event.button !== 0) return;
    const placed = draft[ship];
    if (placed) setOrientation(placed.orientation);
    setDrag({
      ship,
      grab,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      over: null,
    });
  }

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const onMove = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      const moved =
        current.moved ||
        Math.hypot(event.clientX - current.startX, event.clientY - current.startY) >
          DRAG_THRESHOLD_PX;
      const cell = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('.bt-placing [data-row]');
      const over = cell ? squareOf(cell.dataset.row, cell.dataset.col) : null;
      if (
        moved !== current.moved ||
        over?.row !== current.over?.row ||
        over?.col !== current.over?.col
      ) {
        setDrag({ ...current, moved, over });
      }
    };
    const onUp = (event: PointerEvent) => {
      const current = dragRef.current;
      if (!current || event.pointerId !== current.pointerId) return;
      setDrag(null);
      if (!current.moved || event.type === 'pointercancel') return;
      swallowClick.current = true;
      setTimeout(() => {
        swallowClick.current = false;
      }, 0);
      // Dropped off the sea, or somewhere it does not fit: it stays where it was.
      if (current.over) {
        const bow = bowFromGrab(current.over, current.grab, orientationRef.current);
        putShipRef.current(current.ship, { ...bow, orientation: orientationRef.current });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [dragging]);
  // The drop handler outlives a render; it reaches the latest draft through here.
  const putShipRef = useRef(putShip);
  putShipRef.current = putShip;

  function shuffle() {
    setDraft(randomFleet(view.fleet, size, tableRandom));
    setSelected(null);
  }

  function clear() {
    setDraft(view.fleet.map(() => null));
    setSelected(0);
  }

  const complete = draft.every((placement) => placement !== null);
  const fleetOk = complete && checkFleet(draft as ShipPlacement[], view.fleet, size).ok;

  // ---------- What each sea shows ----------

  const enemySeat = seated ? 1 - mySeat : 1;
  const ownSeat = seated ? mySeat : 0;
  const lastShot = view.lastShot;
  const shooterSeat = lastShot ? view.playerIds.indexOf(lastShot.playerId) : -1;
  const shotKey = shotsFired(view.waters);

  function seaOf(seat: number) {
    const waters = view.waters[seat] as WatersView;
    const marks = new Map<string, CellMarks>();
    const at = (row: number, col: number) => {
      const found = marks.get(squareKey(row, col)) ?? {};
      marks.set(squareKey(row, col), found);
      return found;
    };
    const ships: DrawnShip[] = [];
    const hitHere = lastShot !== null && shooterSeat !== seat && view.phase !== 'PLACING';

    if (placing && seat === ownSeat) {
      const lifted = drag?.moved ? drag.ship : null;
      draft.forEach((placement, ship) => {
        if (!placement) return;
        const length = view.fleet[ship] ?? 0;
        for (const cell of shipCells(placement, length)) at(cell.row, cell.col).ship = 'afloat';
        ships.push({
          key: `s${ship}`,
          placement,
          length,
          look: ship === lifted ? 'lifted' : 'afloat',
          shake: shake?.ship === ship ? shake.key : undefined,
        });
      });
      // Where the ship in hand would go.
      let preview: { ship: number; placement: ShipPlacement } | null = null;
      if (drag?.moved && drag.over) {
        const bow = bowFromGrab(drag.over, drag.grab, orientation);
        preview = { ship: drag.ship, placement: { ...bow, orientation } };
      } else if (!drag && selected !== null && hover) {
        preview = { ship: selected, placement: { ...hover, orientation } };
      }
      if (preview) {
        const length = view.fleet[preview.ship] ?? 0;
        // Clipped to the sea, so a ship hanging off the edge shows as far as it reaches.
        const placement = { ...preview.placement };
        const cells = shipCells(placement, length).filter(
          (cell) => cell.row >= 0 && cell.col >= 0 && cell.row < size && cell.col < size,
        );
        const first = cells[0];
        if (first) {
          ships.push({
            key: 'preview',
            placement: { row: first.row, col: first.col, orientation: placement.orientation },
            length: cells.length,
            look: fits(preview.ship, placement) ? 'preview-ok' : 'preview-bad',
          });
        }
      }
    } else {
      const sunkNow = hitHere ? justSunkShip(waters, lastShot) : null;
      for (const ship of waters.ships) {
        for (const cell of shipCells(ship, ship.length)) {
          at(cell.row, cell.col).ship = ship.sunk ? 'sunk' : 'afloat';
        }
        const look: ShipLook = ship.sunk ? 'sunk' : seat === mySeat ? 'afloat' : 'revealed';
        ships.push({
          key: `s${ship.ship}`,
          placement: ship,
          length: ship.length,
          look,
          justSunk: sunkNow?.ship === ship.ship,
        });
      }
    }
    for (const shot of waters.shots) at(shot.row, shot.col).shot = shot.hit ? 'hit' : 'miss';
    if (hitHere && lastShot) at(lastShot.row, lastShot.col).last = true;
    const banner =
      hitHere && lastShot?.result === 'SUNK' ? text.sunkBanner(lastShot.shipLength ?? 0) : null;
    return { waters, marks, ships, banner };
  }

  const own = seaOf(ownSeat);
  const enemy = seaOf(enemySeat);

  const canFire = view.legal.canFire && !disabled;
  const firedAt = new Set(enemy.waters.shots.map((shot) => squareKey(shot.row, shot.col)));

  // ---------- Status ----------

  let status: string | null;
  if (view.phase === 'FINISHED') {
    status = null;
  } else if (view.phase === 'PLACING') {
    const waitingFor = view.playerIds.filter((_, seat) => !view.ready[seat]);
    status = placing
      ? null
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
  const firing = view.phase === 'FIRING';
  // While shots fly, a seated player's eye is on the enemy's sea; their own shrinks beside it.
  const focusEnemy = seated && firing;

  const ownGrid = (
    <Grid
      key="own"
      size={size}
      text={text}
      title={seated ? text.yourWaters : text.watersOf(nameOf(view.playerIds[0] ?? ''))}
      marks={own.marks}
      ships={own.ships}
      scale={focusEnemy ? 'mini' : 'main'}
      placing={placing}
      shotKey={shotKey}
      banner={own.banner}
      onCell={placing && !disabled ? tapSquare : undefined}
      onHover={placing ? setHover : undefined}
      onCellPointerDown={
        placing
          ? (row, col, event) => {
              const ship = shipOn({ row, col });
              const placement = draft[ship];
              if (ship === -1 || !placement) return;
              startDrag(
                ship,
                grabOffset(placement, view.fleet[ship] ?? 0, { row, col }) ?? 0,
                event,
              );
            }
          : undefined
      }
      footer={view.phase !== 'PLACING' && <FleetPips view={view} sunk={own.waters.sunk} />}
    />
  );
  const enemyGrid = !placing && (
    <Grid
      key="enemy"
      size={size}
      text={text}
      target={canFire}
      scale="main"
      title={
        seated
          ? text.enemyWaters(nameOf(view.playerIds[enemySeat] ?? ''))
          : text.watersOf(nameOf(view.playerIds[1] ?? ''))
      }
      marks={enemy.marks}
      ships={enemy.ships}
      shotKey={shotKey}
      banner={enemy.banner}
      onCell={canFire ? (row, col) => sendAction({ type: 'FIRE', row, col }) : undefined}
      canClick={(row, col) => !firedAt.has(squareKey(row, col))}
      footer={view.phase !== 'PLACING' && <FleetPips view={view} sunk={enemy.waters.sunk} />}
    />
  );

  return (
    <div className="stack ban-tau" style={{ '--bt-size': size } as CSSProperties}>
      <PlayerList
        players={view.playerIds.map((playerId, seat) => ({
          id: playerId,
          name: nameOf(playerId),
          isYou: playerId === me,
          isActive:
            view.phase === 'PLACING'
              ? !view.ready[seat]
              : firing && view.turn.activePlayerId === playerId,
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

      {view.phase === 'FINISHED' && <Outcome view={view} me={me} nameOf={nameOf} text={text} />}

      {status && (
        <div className={canFire ? 'bt-status-bar mine' : 'bt-status-bar'}>
          <p className="bt-status" role="status">
            {status}
          </p>
          {lastShot && view.phase !== 'PLACING' && (
            <p className={`bt-last ${lastShot.result.toLowerCase()}`}>
              {text.shot(
                nameOf(lastShot.playerId),
                coordOf(lastShot.row, lastShot.col),
                lastShot.result,
                lastShot.shipLength,
              )}
            </p>
          )}
        </div>
      )}

      {placing && (
        <FleetTray
          text={text}
          fleet={view.fleet}
          draft={draft}
          selected={selected}
          dragging={drag?.moved ? drag.ship : null}
          orientation={orientation}
          fleetOk={fleetOk}
          disabled={disabled}
          onPick={pickFromTray}
          onShipPointerDown={(ship, event) => startDrag(ship, 0, event)}
          onRotate={() => setOrientation(orientation === 'H' ? 'V' : 'H')}
          onShuffle={shuffle}
          onClear={clear}
          onReady={() => sendAction({ type: 'PLACE_FLEET', ships: draft as ShipPlacement[] })}
        />
      )}

      <div className={focusEnemy ? 'bt-seas focus-enemy' : 'bt-seas'}>
        {focusEnemy ? [enemyGrid, ownGrid] : [ownGrid, enemyGrid]}
      </div>

      <details
        className="bt-rules"
        open={rulesOpen}
        onToggle={(event) => setRulesOpen(event.currentTarget.open)}
      >
        <summary>{text.howToPlay}</summary>
        <p className="muted">{text.rules(view.hitShootsAgain)}</p>
      </details>
    </div>
  );
}
