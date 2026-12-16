// Headless validation: data counts, level sanity, and deterministic screenshot scenes.
import { ROUNDS, TOTAL_ROUNDS, TOTAL_KEEPERS } from '../game/src/data/rounds.js';
import { KEEPERS, KIND_LIST } from '../game/src/data/keepers.js';
import { TOOLS, STEP } from '../game/src/config.js';
import { World } from '../game/src/world.js';
import { stageShot } from '../game/src/shots.js';
import { createToolState } from '../game/src/tools.js';
import { shadowAt, tideShadowCenter, TIDE_SHADOW } from '../game/src/tideShadow.js';
import { exposureAt } from '../game/src/light.js';
import { coneLength } from '../game/src/vision.js';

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

const starter = createToolState();
check('starter kit stocks all 6 tools', TOOLS.every((t) => starter.inventory[t.id] === 1), TOOLS.map((t) => `${t.id}:${starter.inventory[t.id]}`).join(' '));

const shadowMid = shadowAt(300, 256, 11);
const shadowOut = shadowAt(300, 256, 0);
const probe = new World(4, { seed: 1 });
const probeLamp = probe.level.lamps[0];
const litExposure = exposureAt(probe.level, probeLamp.x, probeLamp.y, 0, 0);
const darkExposure = exposureAt(probe.level, probeLamp.x, probeLamp.y, 0, 1);
const guardProbe = probe.guards[0];
const fullCone = coneLength(guardProbe, 0, 0);
const shadowCone = coneLength(guardProbe, 0, 1);
check('tide shadow sweeps on a 22s toroidal band', tideShadowCenter(0) === -TIDE_SHADOW.width / 2 && Math.abs(tideShadowCenter(11) - 300) < 0.001 && shadowMid.inside && shadowMid.strength === 1 && !shadowOut.inside && shadowOut.strength === 0, `t0=${tideShadowCenter(0)} t11=${tideShadowCenter(11)} mid=${shadowMid.strength} out=${shadowOut.strength}`);
check('tide shadow dims exposure and keeper sight', Math.abs(darkExposure - (0.1 + (litExposure - 0.1) * 0.28)) < 0.0001 && Math.abs(shadowCone / fullCone - 0.62) < 0.0001 && shadowMid.timer > 0 && shadowOut.timer > 0, `exposure ${litExposure.toFixed(2)}->${darkExposure.toFixed(2)} cone ${fullCone.toFixed(0)}->${shadowCone.toFixed(0)} timer ${shadowOut.timer.toFixed(1)}s`);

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

const play = stageShot('play', { seed: 1 }).world;
const pb = play.breakdown();
const states = play.guards.map((g) => g.state);
check('play cover: BANK $180 vs CARRY $289 exact loss', pb.bankedValue === 180 && pb.carriedValue === 289 && pb.exactLoss === 289 && pb.alarmLevel === 0, `banked=$${pb.bankedValue} carried=$${pb.carriedValue} loss=$${pb.exactLoss}`);
check('play cover: score $280, 2 stars, seen 62.4%', pb.score === 280 && pb.stars === 2 && pb.seenPercent === 62.4, `score=$${pb.score}/${pb.par} stars=${pb.stars} seen=${pb.seenPercent}%`);
check('play cover: runner inside tide shadow with timer', pb.shadow.inside && play.player.inTideShadow && pb.shadowTimer > 0 && Math.abs(pb.shadow.sightMul - shadowAt(play.player.x, play.player.y, play.time).sightMul) < 0.0001, `inside=${pb.shadow.inside} timer=${pb.shadowTimer.toFixed(1)}s sight=${pb.shadow.sightMul.toFixed(2)}`);
check('play cover: near-miss banner 62% -> 22%', play.nearMissBanner && play.nearMissBanner.peak === 62 && play.nearMissBanner.current === 22 && play.nearMissBanner.bonus === 25, JSON.stringify(play.nearMissBanner));
check('play cover: varied keeper states', new Set(states).size >= 4 && states.includes('suspicious') && states.includes('investigate') && states.includes('return') && states.includes('patrol'), states.join(','));
check('play cover: all 6 tools stocked', TOOLS.every((t) => play.tools.inventory[t.id] === 1), TOOLS.map((t) => `${t.id}:${play.tools.inventory[t.id]}`).join(' '));

console.log(failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
