// Deterministic screenshot scenes behind ?shot=title|play|alarm|result.
// Each scene runs the real world rules forward with a small path-following pilot, or stages the
// real scoring calls, so the frame is what the game itself draws.
import { STEP } from './config.js';
import { World } from './world.js';
import { ROUNDS } from './data/rounds.js';
import { carriedCharts, canCastOff, worldCharts } from './loot.js';
import { dist } from './math.js';
import { shadowAt, updateTideShadow, TIDE_SHADOW } from './tideShadow.js';
import { exposureAt } from './light.js';

const CELL = 20;
const DIRS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142],
];

function passable(level, c, r) {
  if (c < 0 || r < 0 || c >= level.grid.cols || r >= level.grid.rows) return false;
  return !level.grid.circleBlocked(c * CELL + CELL / 2, r * CELL + CELL / 2, 10);
}

function nearestPassable(level, c, r) {
  if (passable(level, c, r)) return [c, r];
  for (let ring = 1; ring <= 5; ring += 1) {
    let best = null;
    let bestD = Infinity;
    for (let dr = -ring; dr <= ring; dr += 1) {
      for (let dc = -ring; dc <= ring; dc += 1) {
        if (Math.max(Math.abs(dc), Math.abs(dr)) !== ring) continue;
        if (!passable(level, c + dc, r + dr)) continue;
        const d = dc * dc + dr * dr;
        if (d < bestD) {
          bestD = d;
          best = [c + dc, r + dr];
        }
      }
    }
    if (best) return best;
  }
  return null;
}

function findPath(level, sx, sy, tx, ty) {
  const start = nearestPassable(level, Math.floor(sx / CELL), Math.floor(sy / CELL));
  const goal = nearestPassable(level, Math.floor(tx / CELL), Math.floor(ty / CELL));
  if (!start || !goal) return [{ x: tx, y: ty }];
  const cols = level.grid.cols;
  const rows = level.grid.rows;
  const key = (c, r) => r * cols + c;
  const startKey = key(start[0], start[1]);
  const goalKey = key(goal[0], goal[1]);
  const gScore = new Float64Array(cols * rows).fill(Infinity);
  const fScore = new Float64Array(cols * rows).fill(Infinity);
  const came = new Int32Array(cols * rows).fill(-1);
  const closed = new Uint8Array(cols * rows);
  const open = [startKey];
  gScore[startKey] = 0;
  fScore[startKey] = Math.abs(start[0] - goal[0]) + Math.abs(start[1] - goal[1]);
  while (open.length > 0) {
    let bestIndex = 0;
    for (let i = 1; i < open.length; i += 1) {
      if (fScore[open[i]] < fScore[open[bestIndex]]) bestIndex = i;
    }
    const current = open.splice(bestIndex, 1)[0];
    if (current === goalKey) break;
    if (closed[current]) continue;
    closed[current] = 1;
    const cc = current % cols;
    const cr = Math.floor(current / cols);
    for (const [dc, dr, cost] of DIRS) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (!passable(level, nc, nr)) continue;
      if (dc !== 0 && dr !== 0) {
        if (!passable(level, cc + dc, cr) || !passable(level, cc, cr + dr)) continue;
      }
      const nk = key(nc, nr);
      if (closed[nk]) continue;
      const tentative = gScore[current] + cost;
      if (tentative < gScore[nk]) {
        came[nk] = current;
        gScore[nk] = tentative;
        fScore[nk] = tentative + Math.abs(nc - goal[0]) + Math.abs(nr - goal[1]);
        open.push(nk);
      }
    }
  }
  const points = [];
  let node = goalKey;
  if (came[node] === -1 && node !== startKey) return [{ x: tx, y: ty }];
  while (node !== -1) {
    const c = node % cols;
    const r = Math.floor(node / cols);
    points.push({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });
    if (node === startKey) break;
    node = came[node];
  }
  points.reverse();
  const last = points[points.length - 1];
  if (last && !level.grid.circleBlocked(tx, ty, 8)) points[points.length - 1] = { x: tx, y: ty };
  return points;
}

function idleInput(aimX, aimY) {
  return {
    left: false, right: false, up: false, down: false, sneak: false,
    interactPressed: false, usePressed: false, buyPressed: false,
    mouse: { x: aimX, y: aimY }, mouseActive: true,
    aimAngle: Math.atan2(aimY, aimX),
  };
}

function follow(world, pilot, target, opts = {}) {
  const player = world.player;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy);
  const arrive = opts.arrive ?? 10;
  const input = idleInput(target.x, target.y);
  input.aimAngle = Math.atan2(dy, dx);
  input.sneak = Boolean(opts.sneak);
  if (distance <= arrive) return { input, arrived: true, distance };

  pilot.repathTimer -= STEP;
  pilot.stuckTimer += STEP;
  const moved = dist(player.x, player.y, pilot.lastX, pilot.lastY);
  if (moved > 0.4) {
    pilot.lastX = player.x;
    pilot.lastY = player.y;
    pilot.stuckTimer = 0;
  }
  const needPath = !pilot.path || pilot.repathTimer <= 0 || pilot.stuckTimer > 0.45
    || !pilot.target || dist(target.x, target.y, pilot.target.x, pilot.target.y) > 12;
  if (needPath) {
    pilot.path = findPath(world.level, player.x, player.y, target.x, target.y);
    pilot.pathIndex = 0;
    pilot.target = { x: target.x, y: target.y };
    pilot.repathTimer = 0.8;
    pilot.stuckTimer = 0;
    pilot.lastX = player.x;
    pilot.lastY = player.y;
  }
  while (pilot.pathIndex < pilot.path.length - 1 && dist(player.x, player.y, pilot.path[pilot.pathIndex].x, pilot.path[pilot.pathIndex].y) < 10) {
    pilot.pathIndex += 1;
  }
  const wp = pilot.path[Math.min(pilot.pathIndex, pilot.path.length - 1)] || target;
  const wx = wp.x - player.x;
  const wy = wp.y - player.y;
  input.left = wx < -1.5;
  input.right = wx > 1.5;
  input.up = wy < -1.5;
  input.down = wy > 1.5;
  return { input, arrived: false, distance };
}

function nearestWorldChart(world) {
  const player = world.player;
  const list = worldCharts(world.charts);
  let best = null;
  let bestD = Infinity;
  for (const chart of list) {
    const d = dist(player.x, player.y, chart.x, chart.y);
    if (d < bestD) {
      bestD = d;
      best = chart;
    }
  }
  return best;
}

function pilotInput(world, pilot, opts = {}) {
  const skiff = world.level.skiff;
  const carrying = carriedCharts(world.charts).length;
  if (carrying > 0) {
    const res = follow(world, pilot, skiff, { arrive: 38, sneak: opts.sneak });
    if (res.distance <= 46) res.input.interactPressed = true;
    return res.input;
  }
  const chart = nearestWorldChart(world);
  if (chart) {
    const res = follow(world, pilot, chart, { arrive: 14, sneak: opts.sneak });
    return res.input;
  }
  if (canCastOff(world.charts)) {
    const res = follow(world, pilot, skiff, { arrive: 38, sneak: opts.sneak });
    if (res.distance <= 46) res.input.interactPressed = true;
    return res.input;
  }
  return idleInput(skiff.x, skiff.y);
}

function simulate(world, pilot, seconds, opts = {}) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.status !== 'playing') break;
    const input = pilotInput(world, pilot, opts);
    world.update(STEP, input);
    if (opts.until && opts.until(world)) break;
  }
  return world;
}

function stagePlay(seed) {
  const world = new World(4, { seed: seed + 4 });
  const player = world.player;
  const px = 420;
  const py = 280;

  // Headline decision: two charts banked safe ($180), one chart carried at exact loss ($289).
  world.charts[0].state = 'banked';
  world.charts[2].state = 'banked';
  world.charts[1].state = 'carried';
  world.charts[1].value = 289;
  world.charts[1].pickedAt = 8.4;
  world.bankedValue = 180;
  world.stats.banked = 2;
  world.stats.chartsPicked = 3;
  world.purse = 50;
  world.bonus = 50;
  world.nearMisses = 2;
  world.stats.nearMisses = 2;

  // Put the runner inside the moving tide shadow, near its leading edge.
  const u = px + TIDE_SHADOW.slant * (py - TIDE_SHADOW.playH / 2);
  const targetCx = u - 60;
  const path = TIDE_SHADOW.playW + TIDE_SHADOW.width;
  let t = (((targetCx + TIDE_SHADOW.width / 2) / path) * TIDE_SHADOW.period) % TIDE_SHADOW.period;
  if (t < 0) t += TIDE_SHADOW.period;
  world.time = t;
  world.bellRemaining = world.round.bell - t;
  updateTideShadow(world.tideShadow, t);

  player.x = px;
  player.y = py;
  player.aim = -0.55;
  player.facing = player.aim;
  player.surface = world.level.surfaceAt(px, py);
  player.weight = 7;
  player.slow = 0.084;
  player.speed = 112 * (1 - player.slow);
  const tide = shadowAt(px, py, t);
  player.inTideShadow = tide.inside;
  player.exposure = exposureAt(world.level, px, py, t, tide.strength);

  // Varied keeper states: suspicious near-miss, recovered patrol, investigate, return, calm patrol.
  const g = world.guards;
  Object.assign(g[0], {
    x: 116, y: 180, facing: Math.PI / 2, state: 'suspicious', suspicion: 62.4, peakSuspicion: 62.4,
    nearMissArmed: true, nearMissDone: false, lastSeen: { x: px, y: py },
  });
  Object.assign(g[1], {
    x: 300, y: 165, facing: Math.PI / 2, state: 'patrol', suspicion: 22, peakSuspicion: 62,
    nearMissArmed: false, nearMissDone: true, lastSeen: null,
  });
  Object.assign(g[2], {
    x: 310, y: 460, facing: Math.PI, state: 'investigate', suspicion: 36, peakSuspicion: 36,
    investigate: { x: 280, y: 460, elapsed: 1.2, timer: 1.8, duration: 3.5 },
  });
  Object.assign(g[3], {
    x: 484, y: 380, facing: -Math.PI / 2, state: 'return', suspicion: 12, peakSuspicion: 12,
    patrol: { ...g[3].patrol, index: 1 },
  });
  Object.assign(g[4], {
    x: 150, y: 440, facing: 0, state: 'patrol', suspicion: 4, peakSuspicion: 4,
  });

  world.nearMissBanner = {
    guardName: g[1].name,
    peak: 62,
    current: 22,
    bonus: 25,
    t: 0.5,
    life: 3.6,
  };
  world.toasts = [{ text: 'TIDE SHADOW COVERS YOU - KEEPER SIGHT ×0.62', tone: 'tool', t: 0.2, life: 2.8 }];
  world.tools.selected = 'clicker';
  return { mode: 'game', world, ui: { time: 12.4, hoverKey: null, hoverToolId: null } };
}

function stageAlarm(seed) {
  const world = new World(6, { seed: seed + 6 });
  const pilot = { path: null, pathIndex: 0, repathTimer: 0, target: null, stuckTimer: 0, lastX: world.player.x, lastY: world.player.y };
  simulate(world, pilot, 26, {
    until: (w) => w.status !== 'playing' || (w.time > 3.5 && w.alarm.level >= 1 && carriedCharts(w.charts).length >= 1 && w.guards.some((g) => g.suspicion >= 30)),
  });
  if (world.status === 'playing' && world.alarm.level === 0) world.raiseAlarm(world.guards[0]);
  if (world.status === 'playing') {
    const fallback = [74, 52, 36, 21, 9, 0];
    world.guards.forEach((guard, index) => {
      if (guard.suspicion < 8) {
        guard.suspicion = fallback[index] ?? 0;
        guard.peakSuspicion = guard.suspicion;
      }
    });
    if (carriedCharts(world.charts).length === 0 && world.charts[0].state === 'world') {
      world.charts[0].state = 'carried';
    }
  }
  world.tools.selected = 'foghorn';
  world.tools.active.foghorn = 4.2;
  world.foghornPulse = 0.35;
  return { mode: 'game', world, ui: { time: 15.2, hoverKey: null, hoverToolId: null } };
}

function stageResult(seed) {
  const world = new World(4, { seed: seed + 4 });
  world.time = 96.4;
  world.stats.steps = 286;
  world.stats.noises = 14;
  for (const chart of world.charts) {
    chart.state = 'carried';
    world.bank();
  }
  world.onNearMiss(world.guards[0]);
  world.castOff();
  return { mode: 'game', world, ui: { time: 18.6, hoverKey: 'next', hoverToolId: null } };
}

function stageTitle(seed) {
  const demoWorld = new World(4, { seed: seed + 4 });
  demoWorld.time = 7.5;
  const stars = ROUNDS.map((_, index) => (index < 4 ? [3, 2, 3, 1][index] : 0));
  return {
    mode: 'title',
    world: null,
    demoWorld,
    save: { lastRound: 4, stars },
    ui: { time: 12.4, hoverKey: 'start', hoverToolId: null },
  };
}

export function stageShot(name, options = {}) {
  const seed = options.seed ?? 1;
  if (name === 'play') return stagePlay(seed);
  if (name === 'alarm') return stageAlarm(seed);
  if (name === 'result') return stageResult(seed);
  return stageTitle(seed);
}
