// Builds one tide's archive: obstacles, lamps, surfaces, patrol routes and chart placement.
import { Grid } from './grid.js';
import { KEEPER_BY_ID } from './data/keepers.js';
import { SURFACES } from './config.js';

export const LEVEL_W = 600;
export const LEVEL_H = 512;
export const CELL = 20;

const BASE_OBSTACLES = [
  // Four inner book stacks around the central lightwell.
  { x: 132, y: 188, w: 72, h: 56, kind: 'shelf', label: 'SHELF' },
  { x: 396, y: 188, w: 72, h: 56, kind: 'shelf', label: 'SHELF' },
  { x: 132, y: 328, w: 72, h: 52, kind: 'shelf', label: 'SHELF' },
  { x: 396, y: 328, w: 72, h: 52, kind: 'shelf', label: 'SHELF' },
  // Lightwell ring with a walkable gap on the right side (x 360..396).
  { x: 204, y: 244, w: 192, h: 20, kind: 'rail', label: 'LIGHTWELL' },
  { x: 204, y: 380, w: 192, h: 20, kind: 'rail', label: 'LIGHTWELL' },
  { x: 204, y: 264, w: 20, h: 116, kind: 'rail', label: 'LIGHTWELL' },
  { x: 376, y: 264, w: 20, h: 116, kind: 'rail', label: 'LIGHTWELL' },
  // Vault alcove walls.
  { x: 250, y: 84, w: 8, h: 42, kind: 'rail', label: 'VAULT' },
  { x: 342, y: 84, w: 8, h: 42, kind: 'rail', label: 'VAULT' },
  // Stair side walls.
  { x: 268, y: 140, w: 8, h: 48, kind: 'rail', label: 'STAIR' },
  { x: 324, y: 140, w: 8, h: 48, kind: 'rail', label: 'STAIR' },
  // Outer book stacks.
  { x: 0, y: 84, w: 52, h: 222, kind: 'shelf', label: 'OUTER STACK' },
  { x: 548, y: 84, w: 52, h: 222, kind: 'shelf', label: 'OUTER STACK' },
  // Reading desks.
  { x: 258, y: 246, w: 24, h: 20, kind: 'desk', label: 'DESK' },
  { x: 318, y: 246, w: 24, h: 20, kind: 'desk', label: 'DESK' },
  // Lower benches.
  { x: 200, y: 470, w: 40, h: 16, kind: 'desk', label: 'BENCH' },
  { x: 360, y: 470, w: 40, h: 16, kind: 'desk', label: 'BENCH' },
];

const POCKET_EXTRAS = {
  A: { x: 64, y: 160, w: 30, h: 64, kind: 'shelf', label: 'CRATE' },
  B: { x: 506, y: 160, w: 30, h: 64, kind: 'shelf', label: 'CRATE' },
  C: { x: 64, y: 300, w: 30, h: 56, kind: 'shelf', label: 'CRATE' },
  D: { x: 506, y: 300, w: 30, h: 56, kind: 'shelf', label: 'CRATE' },
  E: { x: 258, y: 392, w: 22, h: 44, kind: 'desk', label: 'CRATE' },
  F: { x: 320, y: 392, w: 22, h: 44, kind: 'desk', label: 'CRATE' },
};

const LAMP_DEFS = [
  { x: 300, y: 104, label: 'Vault' },
  { x: 236, y: 176, label: 'Stair L' },
  { x: 364, y: 176, label: 'Stair R' },
  { x: 236, y: 344, label: 'Mid L' },
  { x: 364, y: 344, label: 'Mid R' },
  { x: 300, y: 452, label: 'Lower' },
  { x: 116, y: 176, label: 'Outer L' },
  { x: 484, y: 176, label: 'Outer R' },
  { x: 116, y: 344, label: 'Low L' },
  { x: 484, y: 344, label: 'Low R' },
];

const ROUTES = [
  [{ x: 116, y: 60 }, { x: 116, y: 180 }, { x: 116, y: 300 }, { x: 116, y: 420 }, { x: 116, y: 480 }],
  [{ x: 240, y: 60 }, { x: 240, y: 188 }, { x: 240, y: 328 }, { x: 240, y: 410 }, { x: 240, y: 480 }],
  [{ x: 360, y: 60 }, { x: 360, y: 188 }, { x: 360, y: 328 }, { x: 360, y: 410 }, { x: 360, y: 480 }],
  [{ x: 484, y: 480 }, { x: 484, y: 360 }, { x: 484, y: 330 }, { x: 420, y: 330 }, { x: 420, y: 480 }],
  [{ x: 150, y: 58 }, { x: 150, y: 120 }, { x: 112, y: 120 }, { x: 112, y: 300 }, { x: 150, y: 300 }, { x: 150, y: 440 }, { x: 150, y: 470 }],
  [{ x: 450, y: 480 }, { x: 450, y: 420 }, { x: 450, y: 360 }, { x: 450, y: 300 }, { x: 450, y: 240 }, { x: 450, y: 180 }],
];

function buildSurfaces(variant) {
  const surfaces = [
    { type: 'water', x: 0, y: 452, w: 84, h: 60 },
    { type: 'water', x: 516, y: 452, w: 84, h: 60 },
    { type: 'wood', x: 0, y: 0, w: 600, h: 30 },
    { type: 'wood', x: 0, y: 30, w: 134, h: 30 },
    { type: 'grate', x: 210, y: 214, w: 24, h: 24 },
    { type: 'grate', x: 366, y: 214, w: 24, h: 24 },
    { type: 'grate', x: 130, y: 250, w: 36, h: 24 },
    { type: 'grate', x: 434, y: 250, w: 36, h: 24 },
    { type: 'grate', x: 280, y: 180, w: 40, h: 22 },
    { type: 'grate', x: 206, y: 452, w: 80, h: 22 },
    { type: 'grate', x: 314, y: 452, w: 80, h: 22 },
  ];
  if (variant === 0) {
    surfaces.push(
      { type: 'rug', x: 210, y: 88, w: 80, h: 36 },
      { type: 'rug', x: 310, y: 88, w: 80, h: 36 },
      { type: 'rug', x: 206, y: 330, w: 68, h: 44 },
      { type: 'rug', x: 326, y: 330, w: 68, h: 44 },
    );
  } else if (variant === 1) {
    surfaces.push(
      { type: 'rug', x: 100, y: 300, w: 68, h: 60 },
      { type: 'rug', x: 432, y: 300, w: 68, h: 60 },
      { type: 'rug', x: 258, y: 138, w: 84, h: 40 },
    );
  } else {
    surfaces.push(
      { type: 'rug', x: 206, y: 88, w: 88, h: 36 },
      { type: 'rug', x: 306, y: 88, w: 88, h: 36 },
      { type: 'rug', x: 214, y: 390, w: 44, h: 54 },
      { type: 'rug', x: 342, y: 390, w: 44, h: 54 },
    );
  }
  return surfaces;
}

function surfaceAt(surfaces, x, y) {
  let type = 'stone';
  for (const s of surfaces) {
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      type = s.type;
      if (type === 'water') return type;
    }
  }
  return type;
}

export function buildLevel(round) {
  const extras = (round.extras || []).map((key) => POCKET_EXTRAS[key]).filter(Boolean);
  const obstacles = BASE_OBSTACLES.concat(extras).map((rect, index) => ({ ...rect, id: `o${index}` }));
  const grid = new Grid(LEVEL_W, LEVEL_H, CELL, obstacles);
  const lamps = LAMP_DEFS.map((lamp, index) => ({
    ...lamp,
    id: `lamp${index}`,
    radius: 150,
    on: !(round.lampsOff || []).includes(index),
    dousedUntil: 0,
  }));
  const surfaces = buildSurfaces(round.surfaceVariant || 0);
  const guardSpawns = round.guardIds.map((keeperId, index) => {
    const keeper = KEEPER_BY_ID[keeperId];
    const route = ROUTES[index % ROUTES.length];
    const first = route[0];
    const second = route[1];
    return {
      keeperId,
      kind: keeper.kind,
      name: keeper.name,
      route,
      x: first.x,
      y: first.y,
      facing: Math.atan2(second.y - first.y, second.x - first.x),
      initialPause: 0.45 + ((round.id + index) % 3) * 0.4,
    };
  });
  const charts = round.charts.map((chart) => ({
    ...chart,
    x: chart.spot.x,
    y: chart.spot.y,
    state: 'world',
    pickedAt: 0,
  }));
  return {
    round,
    width: LEVEL_W,
    height: LEVEL_H,
    obstacles,
    grid,
    lamps,
    surfaces,
    surfaceAt: (x, y) => surfaceAt(surfaces, x, y),
    routes: ROUTES,
    guardSpawns,
    playerStart: { x: 300, y: 480 },
    skiff: { x: 58, y: 28, radius: 22 },
    charts,
    vault: { x: 300, y: 56 },
  };
}

export { ROUTES, LAMP_DEFS, POCKET_EXTRAS };
