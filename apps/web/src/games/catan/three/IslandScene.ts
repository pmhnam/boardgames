import { hexKey, type CatanView, type PortType, type Resource } from '@bgp/game-catan';
import {
  AmbientLight,
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  RingGeometry,
  Scene,
  ShadowMaterial,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from 'three';
import { ICON_PATHS } from '../art/icons';
import {
  RESOURCE_FILL,
  RESOURCE_INK,
  SIZE,
  edgePoints,
  hexCentre,
  pips,
  portLabel,
  portSpot,
  vertexPoint,
  type Point,
} from '../layout';
import {
  GROUND,
  buoy,
  city,
  disposeModels,
  pier,
  road,
  robber,
  scenery,
  settlement,
  tile,
} from './models';

type Board = CatanView['board'];
type HexView = Board['hexes'][number];
type PortView = Board['ports'][number];
type Buildings = CatanView['buildings'];
type Roads = CatanView['roads'];

/** How steeply the island is looked down on, from the horizon. */
const PITCH = (44 * Math.PI) / 180;
const FIELD_OF_VIEW = 26;
/** How far out to sea a port's marker floats from its edge: as on the flat board. */
const PORT_REACH = SIZE * 0.62;
/** How much of the picture the island may fill, edge to edge. */
const FILL = 0.94;
/** Where a number token stands on its tile, south of the middle, and how high its middle is. */
export const TOKEN_SOUTH = 11;
const TOKEN_HEIGHT = GROUND + 11;
const TOKEN_SIZE = 23;
const POP_MS = 380;
const SLIDE_MS = 480;
const TURN_MS = 420;

/** A point on the picture, in CSS pixels from its top left corner. */
export interface ScreenPoint {
  x: number;
  y: number;
}

interface Tween {
  from: number;
  duration: number;
  step(share: number): void;
}

const easeOutBack = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function drawing(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  return [canvas, context];
}

function texture(canvas: HTMLCanvasElement): CanvasTexture {
  const made = new CanvasTexture(canvas);
  made.colorSpace = SRGBColorSpace;
  return made;
}

type TokenState = 'plain' | 'rolled' | 'blocked';

/** A number token as on the flat board: the number, and under it a dot per way to roll it. */
function tokenTexture(number: number, state: TokenState): CanvasTexture {
  const [canvas, context] = drawing(160);
  const red = number === 6 || number === 8;
  context.globalAlpha = state === 'blocked' ? 0.55 : 1;
  if (state === 'rolled') {
    context.fillStyle = '#ffd24a';
    context.beginPath();
    context.arc(80, 80, 78, 0, Math.PI * 2);
    context.fill();
  }
  const face = context.createRadialGradient(64, 56, 8, 80, 80, 70);
  face.addColorStop(0, '#fffaea');
  face.addColorStop(1, '#ead9ae');
  context.fillStyle = face;
  context.strokeStyle = '#5a4424';
  context.lineWidth = 4;
  context.beginPath();
  context.arc(80, 80, 66, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = red ? '#c62a1f' : '#2a2118';
  context.font = '800 66px system-ui, sans-serif';
  context.fillText(String(number), 80, 72);
  const count = pips(number);
  for (let index = 0; index < count; index += 1) {
    context.beginPath();
    context.arc(80 + (index - (count - 1) / 2) * 15, 118, 5, 0, Math.PI * 2);
    context.fill();
  }
  return texture(canvas);
}

/** A port's marker: what it takes and at what rate. */
function portTexture(type: PortType, anyLabel: string): CanvasTexture {
  const [canvas, context] = drawing(160);
  const fill = type === 'any' ? '#fbf3dc' : RESOURCE_FILL[type as Resource];
  const ink = type === 'any' ? '#3d2a12' : RESOURCE_INK[type as Resource];
  context.fillStyle = fill;
  context.strokeStyle = '#2b2116';
  context.lineWidth = 5;
  context.beginPath();
  context.arc(80, 80, 70, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = ink;
  if (type === 'any') {
    context.font = '800 50px system-ui, sans-serif';
    context.fillText(portLabel(type), 80, 68);
    context.font = '700 24px system-ui, sans-serif';
    context.fillText(anyLabel, 80, 110, 110);
  } else {
    context.save();
    context.translate(80 - 38, 20);
    context.scale(76 / 512, 76 / 512);
    context.fill(new Path2D(ICON_PATHS[type as Resource]));
    context.restore();
    context.font = '800 34px system-ui, sans-serif';
    context.fillText(portLabel(type), 80, 118);
  }
  return texture(canvas);
}

function sign(map: CanvasTexture, size: number): Sprite {
  const sprite = new Sprite(new SpriteMaterial({ map, transparent: true }));
  sprite.scale.set(size, size, 1);
  return sprite;
}

function discard(object: Object3D): void {
  object.removeFromParent();
  object.traverse((part) => {
    if (part instanceof Sprite) {
      part.material.map?.dispose();
      part.material.dispose();
    }
  });
}

/**
 * The island built in three dimensions and drawn to a canvas. It knows nothing of the rules
 * or of React: it is told what is on the island and draws it, and answers where a place on
 * the island falls on the picture so that what can be clicked is laid over it.
 *
 * A picture is drawn only when something changed, never in a loop.
 */
export class IslandScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 10, 5000);
  private readonly sun = new DirectionalLight('#fff1d6', 2.3);
  private readonly land = new Group();
  private readonly pieces = new Group();
  private readonly lights = new Group();
  private readonly tokens = new Map<
    string,
    { sprite: Sprite; number: number; state: TokenState }
  >();
  private readonly built = new Map<string, { object: Object3D; kind: string }>();
  private readonly pawn = robber();
  private ghost: Object3D | null = null;
  private pawnAt: Point | null = null;
  private readonly tweens = new Set<Tween>();
  private frame = 0;
  private width = 0;
  private height = 0;
  private azimuth = 0;
  private centre = new Vector3();
  /** What has to be in the picture: the corners of the land, its peaks and the ports. */
  private outline: Vector3[] = [];
  private readonly target = new Vector3();
  private readonly scratch = new Vector3();
  /** How many pixels one unit of the board takes at the middle of the island. */
  unit = 1;
  /** Whether the camera has been stood yet: before that, nothing is anywhere on the picture. */
  framed = false;

  constructor(
    canvas: HTMLCanvasElement,
    /** Called when places on the island have moved on the picture. */
    private readonly onMoved: () => void,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.shadowMap.enabled = true;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.6;
    // The sea is the page's own, behind the canvas: all this adds is the island's shadow on it.
    const sea = new Mesh(new PlaneGeometry(4000, 4000), new ShadowMaterial({ opacity: 0.26 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = 0.05;
    sea.receiveShadow = true;
    this.scene.add(
      new HemisphereLight('#ffffff', '#6f8fa8', 1.25),
      new AmbientLight('#ffffff', 0.35),
      this.sun,
      this.sun.target,
      sea,
      this.land,
      this.lights,
      this.pieces,
      this.pawn,
    );
    this.pawn.visible = false;
  }

  /** Builds the land: it changes only when the island itself does. */
  setIsland(
    board: { hexes: readonly HexView[]; ports: readonly PortView[] },
    anyLabel: string,
  ): void {
    for (const child of [...this.land.children]) discard(child);
    this.tokens.clear();
    const { hexes, ports } = board;
    if (hexes.length === 0) return;
    const extent = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    this.outline = [];
    for (const hex of hexes) {
      const centre = hexCentre(hex);
      const key = hexKey(hex);
      const ground = tile(hex.terrain);
      ground.position.set(centre.x, 0, centre.y);
      const growth = scenery(hex.terrain, key);
      growth.position.x = centre.x;
      growth.position.z = centre.y;
      this.land.add(ground, growth);
      if (hex.number !== null) {
        const sprite = sign(tokenTexture(hex.number, 'plain'), TOKEN_SIZE);
        sprite.position.set(centre.x, TOKEN_HEIGHT, centre.y + TOKEN_SOUTH);
        this.land.add(sprite);
        this.tokens.set(key, { sprite, number: hex.number, state: 'plain' });
      }
      for (let corner = 0; corner < 6; corner += 1) {
        const angle = (Math.PI / 3) * corner;
        this.outline.push(
          new Vector3(
            centre.x + (SIZE + 6) * Math.sin(angle),
            0,
            centre.y + (SIZE + 6) * Math.cos(angle),
          ),
        );
      }
      // Room over every tile for the tallest thing that may stand on it.
      this.outline.push(new Vector3(centre.x, GROUND + 44, centre.y - 12));
      extent.minX = Math.min(extent.minX, centre.x - SIZE);
      extent.maxX = Math.max(extent.maxX, centre.x + SIZE);
      extent.minZ = Math.min(extent.minZ, centre.y - SIZE);
      extent.maxZ = Math.max(extent.maxZ, centre.y + SIZE);
    }
    for (const port of ports) {
      const [a, b] = edgePoints(port.edge);
      const spot = portSpot(port.edge, hexes, PORT_REACH);
      const marker = sign(portTexture(port.type, anyLabel), 21);
      marker.position.set(spot.x, 14, spot.y);
      this.outline.push(new Vector3(spot.x, 0, spot.y), new Vector3(spot.x, 27, spot.y));
      const post = buoy();
      post.position.x = spot.x;
      post.position.z = spot.y;
      this.land.add(
        pier({ x: a.x, z: a.y }, { x: spot.x, z: spot.y }),
        pier({ x: b.x, z: b.y }, { x: spot.x, z: spot.y }),
        post,
        marker,
      );
    }
    const reach = PORT_REACH + 8;
    this.centre.set((extent.minX + extent.maxX) / 2, 0, (extent.minZ + extent.maxZ) / 2);
    // The sun stands in the north-west, high enough that a mountain does not put its
    // neighbour in the dark, and its shadows are worked out for the island and no further.
    const span = Math.max(extent.maxX - extent.minX, extent.maxZ - extent.minZ) / 2 + reach + 30;
    this.sun.position.set(this.centre.x - 260, 520, this.centre.z - 200);
    this.sun.target.position.copy(this.centre);
    const shadow = this.sun.shadow.camera;
    shadow.left = -span;
    shadow.right = span;
    shadow.top = span;
    shadow.bottom = -span;
    shadow.near = 100;
    shadow.far = 1400;
    shadow.updateProjectionMatrix();
    this.frameIsland();
  }

  /** The tiles this turn's roll pays out on, and the one the robber shuts. */
  setTokens(rolled: number | null, blockedKey: string): void {
    for (const child of [...this.lights.children]) {
      child.removeFromParent();
      ((child as Mesh).material as Material).dispose();
      (child as Mesh).geometry.dispose();
    }
    for (const [key, token] of this.tokens) {
      const state: TokenState =
        key === blockedKey ? 'blocked' : token.number === rolled ? 'rolled' : 'plain';
      if (state !== token.state) {
        token.sprite.material.map?.dispose();
        token.sprite.material.map = tokenTexture(token.number, state);
        token.state = state;
      }
      if (state === 'rolled') {
        const glow = new Mesh(
          new RingGeometry(SIZE - 8, SIZE - 3, 6, 1, Math.PI / 2),
          new MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.9 }),
        );
        glow.rotation.x = -Math.PI / 2;
        glow.position.set(
          token.sprite.position.x,
          GROUND + 0.25,
          token.sprite.position.z - TOKEN_SOUTH,
        );
        this.lights.add(glow);
      }
    }
    this.invalidate();
  }

  /** The roads, settlements and cities. A new one arrives; the rest stay as they are. */
  setPieces(buildings: Buildings, roads: Roads, colors: Record<string, string>): void {
    const wanted = new Map<string, { kind: string; make(): Object3D }>();
    for (const [edge, playerId] of Object.entries(roads)) {
      const color = colors[playerId] ?? '#ffffff';
      const [a, b] = edgePoints(edge);
      wanted.set(`road/${edge}`, {
        kind: `road/${color}`,
        make: () => road(color, { x: a.x, z: a.y }, { x: b.x, z: b.y }),
      });
    }
    for (const [vertex, building] of Object.entries(buildings)) {
      const color = colors[building.playerId] ?? '#ffffff';
      const point = vertexPoint(vertex);
      wanted.set(`corner/${vertex}`, {
        kind: `${building.kind}/${color}`,
        make: () => {
          const piece = building.kind === 'city' ? city(color) : settlement(color);
          piece.position.set(point.x, GROUND, point.y);
          // A little over life size: a piece is what the eye looks for first.
          piece.scale.setScalar(1.25);
          return piece;
        },
      });
    }
    // The first pieces are simply there; only what is built afterwards arrives.
    const arrive = this.built.size > 0 && !reducedMotion();
    for (const [key, entry] of this.built) {
      if (wanted.get(key)?.kind === entry.kind) continue;
      entry.object.removeFromParent();
      this.built.delete(key);
    }
    for (const [key, { kind, make }] of wanted) {
      if (this.built.has(key)) continue;
      const object = make();
      this.pieces.add(object);
      this.built.set(key, { object, kind });
      if (arrive) {
        const full = object.scale.clone();
        this.tween(POP_MS, (share) =>
          object.scale.copy(full).multiplyScalar(Math.max(0.01, easeOutBack(share))),
        );
      }
    }
    this.invalidate();
  }

  /** Where the robber stands, and where the viewer is about to send it. */
  setRobber(at: Point | null, pending: Point | null): void {
    if (this.ghost) {
      discard(this.ghost);
      this.ghost.traverse((part) => {
        if (part instanceof Mesh) (part.material as Material).dispose();
      });
      this.ghost = null;
    }
    if (pending) {
      this.ghost = robber(true);
      this.ghost.position.set(pending.x, GROUND, pending.y);
      this.scene.add(this.ghost);
    }
    this.pawn.visible = at !== null;
    if (at) {
      const from = this.pawnAt;
      if (from && (from.x !== at.x || from.y !== at.y) && !reducedMotion()) {
        this.tween(SLIDE_MS, (share) => {
          const eased = easeInOut(share);
          this.pawn.position.set(
            from.x + (at.x - from.x) * eased,
            // It is lifted over whatever stands between the two tiles.
            GROUND + Math.sin(share * Math.PI) * 22,
            from.y + (at.y - from.y) * eased,
          );
        });
      } else {
        this.pawn.position.set(at.x, GROUND, at.y);
      }
    }
    this.pawnAt = at;
    this.invalidate();
  }

  resize(width: number, height: number): void {
    if (width === this.width && height === this.height) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.frameIsland();
  }

  /** Turns the island under the viewer, by an angle in radians. */
  turnBy(angle: number): void {
    this.azimuth += angle;
    this.frameIsland();
  }

  /** The same, over a moment. */
  turnTo(angle: number): void {
    if (reducedMotion()) {
      this.turnBy(angle);
      return;
    }
    const from = this.azimuth;
    this.tween(TURN_MS, (share) => {
      this.azimuth = from + angle * easeInOut(share);
      this.frameIsland();
    });
  }

  /** Where a place on the flat board falls on the picture, `lift` above the ground. */
  project(point: Point, lift = 0): ScreenPoint {
    this.scratch.set(point.x, GROUND + lift, point.y).project(this.camera);
    return {
      x: ((this.scratch.x + 1) / 2) * this.width,
      y: ((1 - this.scratch.y) / 2) * this.height,
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.tweens.clear();
    for (const child of [...this.land.children]) discard(child);
    this.setTokens(null, '');
    this.setRobber(null, null);
    cancelAnimationFrame(this.frame);
    disposeModels();
    this.renderer.dispose();
  }

  /** Stands the camera where the whole island, ports and peaks included, fills the picture. */
  private frameIsland(): void {
    if (this.width === 0 || this.height === 0) return;
    const { camera, outline: corners } = this;
    if (corners.length === 0) return;
    camera.aspect = this.width / this.height;
    camera.updateProjectionMatrix();
    const away = new Vector3(Math.sin(this.azimuth), 0, Math.cos(this.azimuth));
    const offset = away.clone().multiplyScalar(Math.cos(PITCH)).setY(Math.sin(PITCH));
    const halfField = Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    this.target.copy(this.centre);
    let distance = 600;
    for (let pass = 0; pass < 6; pass += 1) {
      let low = 50;
      let high = 4000;
      let top = 0;
      let bottom = 0;
      for (let step = 0; step < 22; step += 1) {
        distance = (low + high) / 2;
        camera.position.copy(this.target).addScaledVector(offset, distance);
        camera.lookAt(this.target);
        camera.updateMatrixWorld();
        let reach = 0;
        top = -Infinity;
        bottom = Infinity;
        for (const corner of corners) {
          this.scratch.copy(corner).project(camera);
          reach = Math.max(reach, Math.abs(this.scratch.x));
          top = Math.max(top, this.scratch.y);
          bottom = Math.min(bottom, this.scratch.y);
        }
        // Up and down the island may sit off the middle, which the next pass puts right.
        if (reach > FILL || top - bottom > 2 * FILL) low = distance;
        else high = distance;
      }
      // Slides what is looked at along the ground until the island is in the middle.
      const middle = (top + bottom) / 2;
      this.target.addScaledVector(away, (-middle * distance * halfField) / Math.sin(PITCH));
    }
    camera.position.copy(this.target).addScaledVector(offset, distance);
    camera.lookAt(this.target);
    camera.updateMatrixWorld();
    this.unit = this.height / (2 * distance * halfField);
    this.framed = true;
    this.invalidate();
    this.onMoved();
  }

  private tween(duration: number, step: (share: number) => void): void {
    this.tweens.add({ from: performance.now(), duration, step });
    this.invalidate();
  }

  /** Asks for one picture, however many things changed since the last. */
  private invalidate(): void {
    if (this.frame !== 0) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      for (const tween of this.tweens) {
        const share = Math.min(1, Math.max(0, (now - tween.from) / tween.duration));
        tween.step(share);
        if (share >= 1) this.tweens.delete(tween);
      }
      if (this.width > 0 && this.height > 0) this.renderer.render(this.scene, this.camera);
      if (this.tweens.size > 0) this.invalidate();
    });
  }
}
