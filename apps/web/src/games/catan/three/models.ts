import type { Terrain } from '@bgp/game-catan';
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshStandardMaterial,
  Shape,
  SphereGeometry,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three';
import { SIZE, TERRAIN_ART } from '../layout';
import { scatter, seeded } from './placement';

// Everything on the island is built here from a handful of plain solids, each with flat
// faces so the light picks them out. Lengths are the flat board's own units: a tile is
// `SIZE` from its middle to a corner. x runs east, z south towards the viewer, y up.

/** How high the land stands out of the sea. */
export const GROUND = 5;
/** How far a road stops short of the corners at its ends, as a share of the edge. */
export const ROAD_INSET = 0.16;

const materials = new Map<string, MeshStandardMaterial>();

/** One material per colour, shared by everything painted with it. */
function paint(color: string, smooth = false): MeshStandardMaterial {
  const key = `${color}/${smooth}`;
  let material = materials.get(key);
  if (!material) {
    material = new MeshStandardMaterial({ color, roughness: 0.92, flatShading: !smooth });
    materials.set(key, material);
  }
  return material;
}

/** A darker tone of a colour: a roof over a wall of the same paint. */
function shade(color: string, by: number): string {
  return `#${new Color(color).multiplyScalar(by).getHexString()}`;
}

const geometries = new Map<string, BufferGeometry>();

function shared<T extends BufferGeometry>(key: string, make: () => T): T {
  let geometry = geometries.get(key);
  if (!geometry) {
    geometry = make();
    geometries.set(key, geometry);
  }
  return geometry as T;
}

// Each solid is made once at size one and stretched to what is asked for.
const box = () => shared('box', () => new BoxGeometry(1, 1, 1));
const cone = (sides: number) => shared(`cone${sides}`, () => new ConeGeometry(1, 1, sides));
const rod = (sides: number) => shared(`rod${sides}`, () => new CylinderGeometry(1, 1, 1, sides));
const lump = (detail: number) => shared(`lump${detail}`, () => new IcosahedronGeometry(1, detail));

function solid(geometry: BufferGeometry, material: Material | Material[]): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A solid of a given size standing on the ground at a spot. */
function standing(
  geometry: BufferGeometry,
  color: string,
  size: [number, number, number],
  at: [number, number, number] = [0, 0, 0],
): Mesh {
  const mesh = solid(geometry, paint(color));
  mesh.scale.set(...size);
  mesh.position.set(at[0], at[1] + size[1] / 2, at[2]);
  return mesh;
}

/** The slab of land a tile is, and the sand it lies on. */
export function tile(terrain: Terrain): Group {
  const group = new Group();
  const art = TERRAIN_ART[terrain];
  const land = solid(
    shared('tile', () => new CylinderGeometry(SIZE - 1.2, SIZE - 0.4, GROUND - 1.6, 6)),
    [paint(shade(art.dark, 0.78)), paint(art.light), paint(art.dark)],
  );
  land.position.y = 1.6 + (GROUND - 1.6) / 2;
  const sand = solid(
    shared('sand', () => new CylinderGeometry(SIZE + 3.5, SIZE + 6.5, 1.6, 6)),
    paint('#efdfb4'),
  );
  sand.position.y = 0.8;
  sand.castShadow = false;
  group.add(land, sand);
  return group;
}

function rock(random: () => number, color: string, size: number): Mesh {
  const mesh = solid(lump(0), paint(color));
  mesh.scale.set(size * (0.8 + random() * 0.5), size * (0.55 + random() * 0.35), size);
  mesh.rotation.set(random() * 3, random() * 3, random() * 3);
  mesh.position.y = size * 0.3;
  return mesh;
}

function pine(random: () => number): Group {
  const tree = new Group();
  const height = 19 + random() * 9;
  const green = ['#2c6e3d', '#37864a', '#245c33'][Math.floor(random() * 3)] as string;
  tree.add(
    standing(rod(5), '#6b4526', [1, height * 0.25, 1]),
    standing(cone(6), green, [5.6, height * 0.5, 5.6], [0, height * 0.18, 0]),
    standing(cone(6), shade(green, 1.12), [4.2, height * 0.42, 4.2], [0, height * 0.42, 0]),
    standing(cone(6), shade(green, 1.22), [2.8, height * 0.32, 2.8], [0, height * 0.68, 0]),
  );
  tree.rotation.y = random() * Math.PI;
  return tree;
}

function peak(random: () => number, radius: number, height: number): Group {
  const mountain = new Group();
  const grey = ['#8b919c', '#7c838f', '#979daa'][Math.floor(random() * 3)] as string;
  const cap = height * 0.34;
  mountain.add(
    standing(cone(6), grey, [radius, height, radius]),
    // The snow is the top of the same cone, a little proud of the rock under it.
    standing(
      cone(6),
      '#f4f6f8',
      [(radius * cap * 1.12) / height, cap, (radius * cap * 1.12) / height],
      [0, height - cap + 0.15, 0],
    ),
  );
  mountain.rotation.y = random() * Math.PI;
  return mountain;
}

function sheep(random: () => number): Group {
  const animal = new Group();
  const body = solid(lump(1), paint('#fbf8ec'));
  body.scale.set(3.6, 2.6, 2.6);
  body.position.y = 3.6;
  animal.add(body, standing(box(), '#3a3632', [1.9, 1.8, 1.7], [3.6, 3.1, 0]));
  for (const [x, z] of [
    [-1.8, -1],
    [-1.8, 1],
    [1.8, -1],
    [1.8, 1],
  ] as const) {
    animal.add(standing(box(), '#3a3632', [0.7, 1.8, 0.7], [x, 0, z]));
  }
  animal.rotation.y = random() * Math.PI * 2;
  return animal;
}

function cactus(random: () => number): Group {
  const plant = new Group();
  const green = '#5d8a4a';
  const height = 8 + random() * 4;
  plant.add(
    standing(rod(6), green, [1.4, height, 1.4]),
    standing(box(), green, [3.4, 1.1, 1.1], [1.9, height * 0.42, 0]),
    standing(rod(6), green, [0.9, height * 0.34, 0.9], [3.4, height * 0.42, 0]),
    standing(box(), green, [2.6, 1, 1], [-1.6, height * 0.58, 0]),
    standing(rod(6), green, [0.8, height * 0.26, 0.8], [-2.8, height * 0.58, 0]),
  );
  plant.rotation.y = random() * Math.PI;
  return plant;
}

/** A low mound: the top of a ball sunk into the ground. */
function mound(color: string, radius: number, height: number): Mesh {
  const mesh = solid(lump(1), paint(color));
  mesh.scale.set(radius, height, radius);
  mesh.castShadow = false;
  return mesh;
}

function place(parent: Group, child: Object3D, x: number, z: number): void {
  child.position.x += x;
  child.position.z += z;
  parent.add(child);
}

const SCENERY: Record<Terrain, (group: Group, random: () => number) => void> = {
  forest(group, random) {
    for (const spot of scatter(random, 9, { radius: 27, gap: 8.5, reach: 3 })) {
      place(group, pine(random), spot.x, spot.z);
    }
    for (const spot of scatter(random, 2, { radius: 26, gap: 12, reach: 2 })) {
      place(group, rock(random, '#77806f', 2.2), spot.x, spot.z);
    }
  },
  mountains(group, random) {
    place(group, peak(random, 16, 34 + random() * 6), -6 + random() * 4, -13);
    place(group, peak(random, 12, 23 + random() * 4), 15, -8 + random() * 3);
    place(group, peak(random, 9, 15 + random() * 4), -20, -2);
    for (const spot of scatter(random, 4, { radius: 28, gap: 9, reach: 3 })) {
      place(group, rock(random, '#6c727d', 2.6 + random() * 1.6), spot.x, spot.z);
    }
  },
  hills(group, random) {
    place(group, mound('#cf7448', 15, 11), -9, -12);
    place(group, mound('#b9582f', 12, 8), 13, -7);
    place(group, mound('#c56a43', 9, 4), -21, 2);
    // A stack of bricks, two on three.
    const stack = new Group();
    for (const [x, y, z] of [
      [-2.9, 0, 0],
      [2.9, 0, 0],
      [-2.9, 0, 3.3],
      [2.9, 0, 3.3],
      [0, 2.4, 0],
      [0, 2.4, 3.3],
    ] as const) {
      stack.add(standing(box(), '#9c4024', [5.2, 2.2, 2.8], [x, y, z]));
    }
    stack.rotation.y = random() * 0.8 - 0.4;
    place(group, stack, 21, 6);
    for (const spot of scatter(random, 3, { radius: 28, gap: 10, reach: 3 })) {
      place(group, rock(random, '#8f4a2c', 2.2 + random()), spot.x, spot.z);
    }
  },
  pasture(group, random) {
    place(group, mound('#a8d56c', 20, 3.2), -4, -12);
    for (const spot of scatter(random, 4, { radius: 25, gap: 11, reach: 4 })) {
      place(group, sheep(random), spot.x, spot.z);
    }
    // A run of fence along the far side.
    const fence = new Group();
    for (let post = -2; post <= 2; post += 1) {
      fence.add(standing(box(), '#7a5230', [0.9, 4.2, 0.9], [post * 6, 0, 0]));
    }
    fence.add(
      standing(box(), '#8a6038', [25, 0.7, 0.5], [0, 1.4, 0]),
      standing(box(), '#8a6038', [25, 0.7, 0.5], [0, 3, 0]),
    );
    fence.rotation.y = 0.5;
    place(group, fence, -8, -25);
    for (const spot of scatter(random, 3, { radius: 27, gap: 9, reach: 2 })) {
      const bush = solid(lump(0), paint('#6fae4a'));
      bush.scale.set(2.4, 1.8, 2.4);
      bush.position.y = 1.2;
      place(group, bush, spot.x, spot.z);
    }
  },
  fields(group, random) {
    // Rows of wheat across the tile, each as long as the tile is wide where it runs.
    const rows = new Group();
    const reach = 28;
    for (let row = -4; row <= 4; row += 1) {
      const across = row * 6;
      const length = 2 * Math.sqrt(reach * reach - across * across);
      const gold = row % 2 === 0 ? '#e9c64d' : '#d3a52e';
      rows.add(
        standing(box(), gold, [length, 2.6 + (row % 2 === 0 ? 0.7 : 0), 3.6], [0, 0, across]),
      );
    }
    rows.rotation.y = 0.42;
    group.add(rows);
    // Two bales lying on their sides.
    for (const [x, z] of [
      [-21, -6],
      [20, -15],
    ] as const) {
      const bale = solid(rod(8), paint('#f0d878'));
      bale.scale.set(3, 4.4, 3);
      bale.rotation.set(Math.PI / 2, 0, random() * Math.PI);
      bale.position.y = 3;
      place(group, bale, x, z);
    }
  },
  desert(group, random) {
    place(group, mound('#e8d6a4', 18, 5), -8, -12);
    place(group, mound('#dcc68c', 13, 3.6), 15, 4);
    place(group, mound('#e4d09a', 10, 3), -18, 10);
    for (const spot of scatter(random, 3, { radius: 26, gap: 13, reach: 3 })) {
      place(group, cactus(random), spot.x, spot.z);
    }
    for (const spot of scatter(random, 3, { radius: 27, gap: 10, reach: 2 })) {
      place(group, rock(random, '#b59c6a', 2 + random() * 1.4), spot.x, spot.z);
    }
  },
};

/** What grows or stands on a tile, the same every time for the same tile. */
export function scenery(terrain: Terrain, key: string): Group {
  const group = new Group();
  SCENERY[terrain](group, seeded(key));
  group.position.y = GROUND;
  return group;
}

/** A solid with the outline of a gable end, as deep as asked, standing on the ground. */
function gabled(width: number, wall: number, ridge: number, depth: number, color: string): Mesh {
  const key = `gable/${width}/${wall}/${ridge}/${depth}`;
  const geometry = shared(key, () => {
    const outline = new Shape();
    outline.moveTo(-width / 2, 0);
    outline.lineTo(width / 2, 0);
    outline.lineTo(width / 2, wall);
    outline.lineTo(0, ridge);
    outline.lineTo(-width / 2, wall);
    outline.closePath();
    const extruded = new ExtrudeGeometry(outline, { depth, bevelEnabled: false });
    extruded.translate(0, 0, -depth / 2);
    return extruded;
  });
  return solid(geometry, paint(color));
}

/** The two slopes of a roof over a gabled house, in a darker tone of its paint. */
function roof(width: number, wall: number, ridge: number, depth: number, color: string): Group {
  const slopes = new Group();
  const rise = ridge - wall;
  const run = width / 2;
  const length = Math.hypot(run, rise) + 0.9;
  for (const side of [-1, 1]) {
    const slope = solid(box(), paint(shade(color, 0.62)));
    slope.scale.set(length, 0.8, depth + 1.4);
    slope.rotation.z = side * -Math.atan2(rise, run);
    slope.position.set((side * run) / 2, wall + rise / 2 + 0.35, 0);
    slopes.add(slope);
  }
  return slopes;
}

export function settlement(color: string): Group {
  const house = new Group();
  house.add(gabled(8.5, 5.2, 9.2, 8, color), roof(8.5, 5.2, 9.2, 8, color));
  house.rotation.y = 0.5;
  return house;
}

export function city(color: string): Group {
  const town = new Group();
  const hall = new Group();
  hall.add(gabled(9, 5, 8.6, 8.5, color), roof(9, 5, 8.6, 8.5, color));
  hall.position.x = -4;
  const spire = standing(cone(4), shade(color, 0.62), [5.4, 5, 5.4], [4.6, 13, 0]);
  spire.rotation.y = Math.PI / 4;
  town.add(hall, standing(box(), color, [7, 13, 7.5], [4.6, 0, 0]), spire);
  town.rotation.y = 0.5;
  return town;
}

/** A road from one corner to the next, lying on the ground between two tiles. */
export function road(
  color: string,
  from: { x: number; z: number },
  to: { x: number; z: number },
): Mesh {
  const length = Math.hypot(to.x - from.x, to.z - from.z) * (1 - 2 * ROAD_INSET);
  const mesh = solid(box(), paint(color));
  mesh.scale.set(length, 2.6, 4.6);
  mesh.position.set((from.x + to.x) / 2, GROUND + 1.3, (from.z + to.z) / 2);
  mesh.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
  return mesh;
}

/** The robber: a dark pawn. `ghost` is where it is about to be sent. */
export function robber(ghost = false): Group {
  const pawn = new Group();
  const material = ghost
    ? new MeshStandardMaterial({ color: '#26282c', transparent: true, opacity: 0.5 })
    : paint('#26282c', true);
  const body = solid(
    shared('pawn', () => new CylinderGeometry(2.4, 5.6, 13, 14)),
    material,
  );
  body.position.y = 7.5;
  const head = solid(
    shared('head', () => new SphereGeometry(4, 16, 12)),
    material,
  );
  head.position.y = 16.5;
  const foot = solid(rod(14), material);
  foot.scale.set(6.4, 1.6, 6.4);
  foot.position.y = 0.8;
  pawn.add(foot, body, head);
  if (ghost) pawn.traverse((part) => (part.castShadow = false));
  return pawn;
}

/** One of the two piers of a port, from a corner of the coast out to its marker. */
export function pier(from: { x: number; z: number }, to: { x: number; z: number }): Mesh {
  const mesh = solid(box(), paint('#7a5230'));
  mesh.scale.set(Math.hypot(to.x - from.x, to.z - from.z), 1.2, 3.4);
  mesh.position.set((from.x + to.x) / 2, 2.4, (from.z + to.z) / 2);
  mesh.rotation.y = -Math.atan2(to.z - from.z, to.x - from.x);
  return mesh;
}

/** The post a port's marker hangs over. */
export function buoy(): Mesh {
  return standing(rod(8), '#7a5230', [1.1, 7, 1.1]);
}

/** Frees what the island was built from, when the page is done with it. */
export function disposeModels(): void {
  for (const material of materials.values()) material.dispose();
  for (const geometry of geometries.values()) geometry.dispose();
  materials.clear();
  geometries.clear();
}
