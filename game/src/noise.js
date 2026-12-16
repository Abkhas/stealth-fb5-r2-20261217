// Surface-aware footstep noise, throwable clatter and foghorn masking.
import { SURFACES, PLAYER } from './config.js';
import { dist } from './math.js';
import { addSuspicion } from './suspicion.js';
import { carriedWeight } from './loot.js';

export function surfaceMultiplier(level, x, y) {
  const type = level.surfaceAt(x, y);
  return { type, multiplier: (SURFACES[type] || SURFACES.stone).noise };
}

export function footstepRadius(world) {
  const { level, player } = world;
  const surface = surfaceMultiplier(level, player.x, player.y);
  const weight = carriedWeight(world.charts);
  const weightFactor = 1 + weight * 0.03;
  const sneakFactor = player.sneaking ? 0.52 : 1;
  return {
    radius: 62 * surface.multiplier * weightFactor * sneakFactor,
    surface: surface.type,
    multiplier: surface.multiplier,
  };
}

export function emitFootstep(world) {
  if (world.tools.active.foghorn > 0 || world.tools.active.softsoles > 0) {
    if (world.tools.active.foghorn > 0) world.maskedNoise += 1;
    return null;
  }
  const info = footstepRadius(world);
  return emitNoise(world, {
    x: world.player.x,
    y: world.player.y,
    radius: info.radius,
    kind: 'step',
    surface: info.surface,
    label: `${SURFACES[info.surface].label} STEP`,
  });
}

export function emitNoise(world, noise) {
  const now = world.time;
  const masked = world.tools.active.foghorn > 0 && noise.kind !== 'foghorn';
  const ring = {
    x: noise.x,
    y: noise.y,
    radius: noise.radius,
    kind: noise.kind,
    label: noise.label || 'NOISE',
    t: 0,
    life: 0.65,
    masked,
  };
  world.noiseRings.push(ring);
  if (world.noiseRings.length > 18) world.noiseRings.shift();
  if (masked) {
    world.maskedNoise += 1;
    return { masked: true, heard: 0 };
  }
  if (noise.kind === 'clatter') world.sound('clatter');
  let heard = 0;
  for (const guard of world.guards) {
    if (guard.state === 'alerted') continue;
    const reach = noise.radius * guard.props.hearing;
    const d = dist(guard.x, guard.y, noise.x, noise.y);
    if (d > reach) continue;
    heard += 1;
    if (noise.kind === 'clatter') {
      guard.investigate = { x: noise.x, y: noise.y, timer: 0, duration: 2.6 };
      guard.state = 'investigate';
      guard.lostTimer = 0;
      addSuspicion(guard, 18);
      guard.alertPing = 1.2;
    } else if (noise.kind === 'step') {
      if (guard.state === 'patrol' || guard.state === 'return') {
        guard.investigate = { x: noise.x, y: noise.y, timer: 0, duration: 1.9 };
        guard.state = 'investigate';
        guard.lostTimer = 0;
        addSuspicion(guard, 12);
        guard.alertPing = 0.8;
      } else if (guard.state === 'suspicious') {
        guard.lastSeen = { x: noise.x, y: noise.y };
        addSuspicion(guard, 8);
      }
    }
  }
  if (heard > 0 && world.learning) {
    const stop = world.learning.record(noise.x, noise.y, noise.kind === 'step' ? 'sound' : 'clatter');
    if (stop) world.toast('PATROL LEARNED A STOP', 'learn');
  }
  return { masked: false, heard };
}

export function updateNoiseRings(world, dt) {
  for (const ring of world.noiseRings) ring.t += dt;
  world.noiseRings = world.noiseRings.filter((ring) => ring.t < ring.life);
}
