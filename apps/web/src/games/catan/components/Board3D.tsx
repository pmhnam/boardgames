import { TERRAIN_RESOURCE, hexKey, type CatanView } from '@bgp/game-catan';
import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useTips } from '../../shared/Tip';
import { playerName } from '../../types';
import { useHints } from '../hints';
import {
  SIZE,
  boundsOf,
  edgePoints,
  hexCentre,
  pips,
  portSpot,
  towards,
  vertexPoint,
  type Point,
} from '../layout';
import { IslandScene, TOKEN_SOUTH, type ScreenPoint } from '../three/IslandScene';
import { ROAD_INSET } from '../three/models';
import { useCatanText } from '../useCatanText';
import type { BoardProps } from './Board';
import { HintText } from './HintText';
import { Icon } from './Icon';

type HexView = CatanView['board']['hexes'][number];
type PortView = CatanView['board']['ports'][number];

/** As on the flat board: sea enough around the island for its ports. */
const PAD_X = SIZE * 1.05;
const PAD_Y = SIZE * 0.85;
const PORT_REACH = SIZE * 0.62;
/** Looked at from the south the island is less deep than it is wide: the picture is too. */
const DEPTH = 0.74;
/** How far the pointer goes before a press is a turn of the island and not a click. */
const DRAG_START = 6;
/** A turn of the island by its buttons: from one side of a tile to the next. */
const TURN_STEP = Math.PI / 3;
const NONE: readonly string[] = [];

type Project = (point: Point, lift?: number) => ScreenPoint;

const corners = (centre: Point, size: number): Point[] =>
  [0, 1, 2, 3, 4, 5].map((corner) => {
    const angle = (Math.PI / 3) * corner - Math.PI / 2;
    return { x: centre.x + size * Math.cos(angle), y: centre.y + size * Math.sin(angle) };
  });

const outline = (project: Project, centre: Point, size: number): string =>
  corners(centre, size)
    .map((corner) => {
      const { x, y } = project(corner);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

/** What makes an SVG shape behave like a button for the mouse and the keyboard. */
function clickable(label: string, onActivate: () => void) {
  return {
    role: 'button',
    tabIndex: 0,
    'aria-label': label,
    onClick: onActivate,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onActivate();
    },
  };
}

// The island itself is on the canvas. What is laid over it here cannot be seen, or is what
// the viewer may click: every shape is where the canvas shows the thing it stands for, so a
// hint, a click and a screen reader find the same things as on the flat board.

const HexSpot = memo(function HexSpot({
  hex,
  blocked,
  points,
}: {
  hex: HexView;
  blocked: boolean;
  points: string;
}) {
  const text = useCatanText();
  const hints = useHints();
  const tips = useTips();
  const description =
    hex.number === null ? text.terrain[hex.terrain] : text.producesOn(hex.terrain, hex.number);
  const resource = TERRAIN_RESOURCE[hex.terrain];
  const hint =
    hex.number === null || resource === null
      ? hints.desert
      : hints.hex(hex.terrain, resource, hex.number, pips(hex.number));
  return (
    <g
      role="img"
      aria-label={blocked ? text.robberHere(description) : description}
      {...tips.anchor('tip')}
    >
      {tips.bubble(
        'tip',
        <>
          <HintText hint={hint} />
          {blocked && <span className="catan-tip-warn">{hints.robberHere}</span>}
        </>,
      )}
      <polygon className="catan-hit" points={points} />
    </g>
  );
});

const PortSpot = memo(function PortSpot({
  port,
  x,
  y,
  r,
}: {
  port: PortView;
  x: number;
  y: number;
  r: number;
}) {
  const text = useCatanText();
  const hints = useHints();
  const tips = useTips();
  const label = port.type === 'any' ? text.portAny : text.portOf(port.type);
  return (
    <g role="img" aria-label={label} {...tips.anchor('tip')}>
      {tips.bubble('tip', <HintText hint={hints.port(port.type)} />)}
      <circle className="catan-hit" cx={x} cy={y} r={r} />
    </g>
  );
});

const RoadSpot = memo(function RoadSpot({
  owner,
  x1,
  y1,
  x2,
  y2,
  width,
}: {
  owner: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}) {
  const hints = useHints();
  const tips = useTips();
  const hint = hints.roadOf(owner);
  return (
    <g role="img" aria-label={hint.title} {...tips.anchor('tip')}>
      {tips.bubble('tip', <HintText hint={hint} />)}
      <line className="catan-hit" x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={width} />
    </g>
  );
});

const PieceSpot = memo(function PieceSpot({
  city,
  owner,
  x,
  y,
  r,
}: {
  city: boolean;
  owner: string;
  x: number;
  y: number;
  r: number;
}) {
  const hints = useHints();
  const tips = useTips();
  const hint = city ? hints.cityOf(owner) : hints.settlementOf(owner);
  return (
    <g role="img" aria-label={hint.title} {...tips.anchor('tip')}>
      {tips.bubble('tip', <HintText hint={hint} />)}
      <circle className="catan-hit" cx={x} cy={y} r={r} />
    </g>
  );
});

/**
 * The island in three dimensions: the same island, pieces and places to click as `Board`,
 * built as a model the viewer can turn. `onUnavailable` is called where the browser cannot
 * draw it, so the flat board can take its place.
 */
export default function Board3D({
  board,
  buildings,
  roads,
  colors,
  players,
  rolled = null,
  accent = '#ffffff',
  vertexTargets = NONE,
  edgeTargets = NONE,
  hexTargets = NONE,
  selectedHex = null,
  onVertex,
  onEdge,
  onHex,
  onUnavailable,
}: BoardProps & { onUnavailable(): void }) {
  const text = useCatanText();
  const { hexes, ports, robber } = board;
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<IslandScene | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Counts the times the picture moved: what is laid over it is placed again for each.
  const [, setMoved] = useState(0);
  const unavailable = useRef(onUnavailable);
  unavailable.current = onUnavailable;

  useEffect(() => {
    const element = canvas.current;
    const box = frame.current;
    if (!element || !box) return;
    let made: IslandScene;
    try {
      made = new IslandScene(element, () => setMoved((count) => count + 1));
    } catch {
      unavailable.current();
      return;
    }
    const lost = () => unavailable.current();
    element.addEventListener('webglcontextlost', lost);
    const observer = new ResizeObserver(() => {
      const next = { width: box.clientWidth, height: box.clientHeight };
      made.resize(next.width, next.height);
      setSize((now) => (now.width === next.width && now.height === next.height ? now : next));
    });
    observer.observe(box);
    setScene(made);
    return () => {
      observer.disconnect();
      element.removeEventListener('webglcontextlost', lost);
      made.dispose();
      setScene(null);
    };
  }, []);

  const byKey = useMemo(() => new Map(hexes.map((hex) => [hexKey(hex), hex])), [hexes]);
  const bounds = useMemo(() => boundsOf(hexes, PAD_X, PAD_Y), [hexes]);
  /** The robber stands north of the number, among whatever grows there. */
  const robberSpot = (key: string | null): Point | null => {
    const hex = key === null ? undefined : byKey.get(key);
    if (!hex) return null;
    const centre = hexCentre(hex);
    return { x: centre.x, y: centre.y - (hex.number === null ? 0 : TOKEN_SOUTH) };
  };

  useEffect(() => scene?.setIsland({ hexes, ports }, text.any), [scene, hexes, ports, text.any]);
  useEffect(() => scene?.setPieces(buildings, roads, colors), [scene, buildings, roads, colors]);
  useEffect(() => scene?.setTokens(rolled, robber), [scene, hexes, rolled, robber]);
  useEffect(() => {
    scene?.setRobber(robberSpot(robber), selectedHex !== robber ? robberSpot(selectedHex) : null);
    // `robberSpot` reads only what is listed here.
  }, [scene, byKey, robber, selectedHex]);

  // A press that moves is a turn of the island; one that does not is a click on what is under it.
  const drag = useRef<{ id: number; x: number; turning: boolean } | null>(null);
  const turned = useRef(false);
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { id: event.pointerId, x: event.clientX, turning: false };
    turned.current = false;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const held = drag.current;
    if (!held || held.id !== event.pointerId || !scene) return;
    const moved = event.clientX - held.x;
    if (!held.turning) {
      if (Math.abs(moved) < DRAG_START) return;
      held.turning = true;
      turned.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    held.x = event.clientX;
    scene.turnBy((-moved / Math.max(size.width, 1)) * Math.PI);
  };
  const onPointerEnd = () => {
    drag.current = null;
  };

  const ready = scene !== null && scene.framed && size.width > 0 && size.height > 0;
  const project: Project = (point, lift) => (scene as IslandScene).project(point, lift);
  const unit = scene?.unit ?? 1;

  return (
    <div
      ref={frame}
      className={drag.current?.turning ? 'catan-board3d turning' : 'catan-board3d'}
      style={{ '--island-shape': `${bounds.width} / ${bounds.height * DEPTH}` } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onClickCapture={(event) => {
        if (!turned.current) return;
        turned.current = false;
        event.stopPropagation();
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {ready && (
        <svg
          className="catan-board3d-over"
          role="group"
          aria-label={text.island}
          viewBox={`0 0 ${size.width} ${size.height}`}
        >
          {hexes.map((hex) => {
            const key = hexKey(hex);
            return (
              <HexSpot
                key={key}
                hex={hex}
                blocked={key === robber}
                points={outline(project, hexCentre(hex), SIZE - 1.2)}
              />
            );
          })}

          {ports.map((port) => {
            const spot = project(portSpot(port.edge, hexes, PORT_REACH), 9);
            return <PortSpot key={port.edge} port={port} x={spot.x} y={spot.y} r={11 * unit} />;
          })}

          {hexTargets.map((key) => {
            const hex = byKey.get(key);
            if (!hex) return null;
            return (
              <polygon
                key={key}
                className="catan-target hex"
                points={outline(project, hexCentre(hex), SIZE - 4)}
                {...clickable(text.moveRobberTo(hex.terrain, key), () => onHex?.(key))}
              />
            );
          })}

          {Object.entries(roads).map(([edge, playerId]) => {
            const [a, b] = edgePoints(edge);
            const from = project(towards(a, b, ROAD_INSET), 1.5);
            const to = project(towards(b, a, ROAD_INSET), 1.5);
            return (
              <RoadSpot
                key={edge}
                owner={playerName(players, playerId)}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                width={7 * unit}
              />
            );
          })}

          {edgeTargets.map((edge) => {
            const [a, b] = edgePoints(edge);
            const from = project(towards(a, b, ROAD_INSET), 1);
            const to = project(towards(b, a, ROAD_INSET), 1);
            const line = { x1: from.x, y1: from.y, x2: to.x, y2: to.y };
            return (
              <g
                key={edge}
                className="catan-target edge"
                {...clickable(text.buildRoadHere, () => onEdge?.(edge))}
              >
                <line className="catan-hit" {...line} />
                <line className="catan-target-edge" {...line} />
                <line className="catan-target-bed" {...line} />
                <line className="catan-target-core" {...line} stroke={accent} />
              </g>
            );
          })}

          {Object.entries(buildings).map(([vertex, building]) => {
            const city = building.kind === 'city';
            const spot = project(vertexPoint(vertex), city ? 7 : 4.5);
            return (
              <PieceSpot
                key={vertex}
                city={city}
                owner={playerName(players, building.playerId)}
                x={spot.x}
                y={spot.y}
                r={(city ? 11 : 8) * unit}
              />
            );
          })}

          {vertexTargets.map((vertex) => {
            const upgrade = buildings[vertex] !== undefined;
            const spot = project(vertexPoint(vertex), upgrade ? 7 : 1);
            return (
              <g
                key={vertex}
                className={upgrade ? 'catan-target vertex upgrade' : 'catan-target vertex'}
                transform={`translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) scale(${unit.toFixed(3)})`}
                {...clickable(upgrade ? text.buildCityHere : text.buildSettlementHere, () =>
                  onVertex?.(vertex),
                )}
              >
                <circle className="catan-hit" r={15} />
                <circle className="catan-target-ring" r={upgrade ? 14.5 : 8} />
                {!upgrade && <circle className="catan-target-dot" r={4} fill={accent} />}
              </g>
            );
          })}
        </svg>
      )}
      <div className="catan-turn-tools" role="group" aria-label={text.turnIsland}>
        <button
          type="button"
          className="secondary catan-view-tool"
          aria-label={text.turnLeft}
          title={text.turnLeft}
          onClick={() => scene?.turnTo(TURN_STEP)}
        >
          <Icon name="turnLeft" />
        </button>
        <button
          type="button"
          className="secondary catan-view-tool"
          aria-label={text.turnRight}
          title={text.turnRight}
          onClick={() => scene?.turnTo(-TURN_STEP)}
        >
          <Icon name="turnRight" />
        </button>
      </div>
    </div>
  );
}
