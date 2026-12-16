// Player movement, weight slow-down, footsteps, aim and automatic chart pickup.
import { PLAYER } from './config.js';
import { dist } from './math.js';
import { carriedWeight, pickupChart } from './loot.js';
import { emitFootstep } from './noise.js';
import { exposureAt } from './light.js';
import { shadowAt } from './tideShadow.js';

export function createPlayer(level) {
  return {
    x: level.playerStart.x,
    y: level.playerStart.y,
    radius: PLAYER.radius,
    facing: -Math.PI / 2,
    aim: -Math.PI / 2,
    sneaking: false,
    moving: false,
    weight: 0,
    slow: 0,
    speed: PLAYER.speed,
    stepTimer: 0.08,
    graceTimer: 0,
    exposure: 0.1,
    inTideShadow: false,
    surface: 'stone',
    hurtFlash: 0,
    pickupPulse: 0,
    bob: 0,
    trail: [],
  };
}

export function updatePlayer(world, dt, input) {
  const player = world.player;
  if (player.graceTimer > 0) player.graceTimer = Math.max(0, player.graceTimer - dt);
  if (player.hurtFlash > 0) player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  if (player.pickupPulse > 0) player.pickupPulse = Math.max(0, player.pickupPulse - dt);

  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my);
  if (len > 0) {
    mx /= len;
    my /= len;
  }
  player.moving = len > 0;
  player.sneaking = Boolean(input.sneak);

  const weight = carriedWeight(world.charts);
  player.weight = weight;
  player.slow = Math.min(PLAYER.maxWeightSlow, weight * PLAYER.weightSlowPerKg);
  const baseSpeed = player.sneaking ? PLAYER.sneakSpeed : PLAYER.speed;
  player.speed = baseSpeed * (1 - player.slow);

  if (player.moving) {
    const moved = world.level.grid.moveCircle(player.x, player.y, mx * player.speed * dt, my * player.speed * dt, player.radius);
    player.x = moved.x;
    player.y = moved.y;
    player.bob += dt * player.speed * 0.06;
    player.trail.push({ x: player.x, y: player.y, t: world.time });
    if (player.trail.length > 16) player.trail.shift();
  }

  if (input.mouseActive) {
    player.aim = Math.atan2(input.mouse.y - player.y, input.mouse.x - player.x);
  } else if (player.moving) {
    player.aim = Math.atan2(my, mx);
  }
  player.facing = player.aim;

  player.surface = world.level.surfaceAt(player.x, player.y);
  const tide = shadowAt(player.x, player.y, world.time);
  player.inTideShadow = tide.inside;
  player.exposure = exposureAt(world.level, player.x, player.y, world.time, tide.strength);

  if (player.moving) {
    player.stepTimer -= dt;
    if (player.stepTimer <= 0) {
      const noise = emitFootstep(world);
      if (noise) {
        world.stats.noises += 1;
        world.sound('step');
      }
      player.stepTimer = player.sneaking ? PLAYER.sneakInterval : PLAYER.footstepInterval;
      world.stats.steps += 1;
    }
  } else {
    player.stepTimer = Math.min(player.stepTimer, 0.1);
  }

  for (const chart of world.charts) {
    if (chart.state !== 'world') continue;
    if (dist(player.x, player.y, chart.x, chart.y) < 19) {
      if (pickupChart(chart, player, world.time)) {
        player.pickupPulse = 0.45;
        world.stats.chartsPicked += 1;
        world.sound('pickup');
        world.toast(`PICKED UP ${chart.name.toUpperCase()} (${chart.weight}kg, $${chart.value})`, 'loot');
      }
    }
  }
}

export function resetPlayerAtStart(world) {
  const player = world.player;
  player.x = world.level.playerStart.x;
  player.y = world.level.playerStart.y;
  player.trail = [];
  player.moving = false;
  player.stepTimer = 0.12;
}
