// Lamp pools, shadow exposure and the Lamp Snuffer tool.
import { clamp, dist } from './math.js';

export function isLampOn(lamp, time) {
  return lamp.on && time >= lamp.dousedUntil;
}

export function douseLamp(lamp, time, duration) {
  lamp.dousedUntil = Math.max(lamp.dousedUntil, time + duration);
}

export function activeLamps(level, time) {
  return level.lamps.filter((lamp) => isLampOn(lamp, time));
}

export function exposureAt(level, x, y, time, shadowStrength = 0) {
  let best = 0;
  for (const lamp of level.lamps) {
    if (!isLampOn(lamp, time)) continue;
    const d = dist(lamp.x, lamp.y, x, y);
    if (d >= lamp.radius) continue;
    const value = 1 - d / lamp.radius;
    if (value > best) best = value;
  }
  const shadowMul = 1 - 0.72 * clamp(shadowStrength, 0, 1);
  return clamp(0.1 + best * 0.9 * shadowMul, 0.1, 1);
}

export function nearestLamp(level, x, y, time, maxDist = 96) {
  let best = null;
  let bestD = maxDist;
  for (const lamp of level.lamps) {
    if (!isLampOn(lamp, time)) continue;
    const d = dist(lamp.x, lamp.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = lamp;
    }
  }
  return best ? { lamp: best, distance: bestD } : null;
}

export function lampRemaining(lamp, time) {
  return Math.max(0, lamp.dousedUntil - time);
}

export function lampCount(level, time) {
  return activeLamps(level, time).length;
}
