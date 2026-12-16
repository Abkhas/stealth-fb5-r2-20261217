// Headless validation: data counts, level sanity, and deterministic screenshot scenes.
import { ROUNDS, TOTAL_ROUNDS, TOTAL_KEEPERS } from '../game/src/data/rounds.js';
import { KEEPERS, KIND_LIST } from '../game/src/data/keepers.js';
import { TOOLS, STEP } from '../game/src/config.js';
import { World } from '../game/src/world.js';
import { stageShot } from '../game/src/shots.js';

let failures = 0;
function check(label, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ` — ${detail}` : ''}`);
}

check('14 rounds', ROUNDS.length === 14 && TOTAL_ROUNDS === 14, `${ROUNDS.length}`);
const uniqueKeepers = new Set(KEEPERS.map((k) => k.id));
const uniqueNames = new Set(KEEPERS.map((k) => k.name));
const kinds = new Set(KEEPERS.map((k) => k.kind));
check('72 named keepers', TOTAL_KEEPERS === 72 && uniqueKeepers.size === 72 && uniqueNames.size === 72, `${TOTAL_KEEPERS} unique ids ${uniqueKeepers.size} names ${uniqueNames.size}`);
check('7 keeper kinds', kinds.size === 7 && KIND_LIST.length === 7, `${kinds.size}`);
check('6 priced tools', TOOLS.length === 6 && TOOLS.every((t) => t.price > 0), TOOLS.map((t) => `${t.name}$${t.price}`).join(' '));
check('every round has 3 charts and par', ROUNDS.every((r) => r.charts.length === 3 && r.par === 50 + r.charts.reduce((s, c) => s + c.value, 0)));

for (const round of ROUNDS) {
  const world = new World(round.id - 1, { seed: 1 });
  const blockedCharts = world.charts.filter((c) => world.level.grid.circleBlocked(c.x, c.y, 9));
  const atStart = world.charts.filter((c) => Math.hypot(c.x - world.player.x, c.y - world.player.y) < 24);
  check(`round ${round.id} charts clear of walls and start`, blockedCharts.length === 0 && atStart.length === 0, `blocked=${blockedCharts.length} atStart=${atStart.length}`);
  const guardBlocked = world.guards.filter((g) => world.level.grid.circleBlocked(g.x, g.y, 10));
  check(`round ${round.id} guards start clear`, guardBlocked.length === 0, `blocked=${guardBlocked.length}`);
  for (let i = 0; i < 300 && world.status === 'playing'; i += 1) {
    world.update(STEP, {
      left: false, right: false, up: false, down: false, sneak: false,
      interactPressed: false, mouse: { x: 300, y: 256 }, mouseActive: false, aimAngle: -Math.PI / 2,
    });
  }
  check(`round ${round.id} idle sim 5s`, world.status === 'playing' || world.status === 'failed', `status=${world.status} time=${world.time.toFixed(1)}`);
}

for (const name of ['title', 'play', 'alarm', 'result']) {
  const scene = stageShot(name, { seed: 1 });
  const w = scene.world;
  if (w) {
    const b = w.breakdown();
    console.log(`SHOT ${name}: mode=${scene.mode} status=${w.status} time=${w.time.toFixed(2)} player=(${w.player.x.toFixed(0)},${w.player.y.toFixed(0)}) purse=$${b.purse} banked=$${b.bankedValue} carried=${b.carriedCount} alarm=${b.alarmLevel} loss=$${b.exactLoss} score=${b.score}/${b.par} stars=${b.stars} susp=[${w.guards.map((g) => Math.round(g.suspicion)).join(',')}] toasts=${w.toasts.length}`);
  } else {
    console.log(`SHOT ${name}: mode=${scene.mode} demoTime=${scene.demoWorld.time.toFixed(1)}`);
  }
}

console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
