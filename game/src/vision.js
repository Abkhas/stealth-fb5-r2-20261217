// Raycast cone geometry and visual line-of-sight checks.
import { angleDiff, clamp } from './math.js';
import { ALARM } from './config.js';
import { TIDE_SHADOW } from './tideShadow.js';

const CONE_LENGTH_SCALE = 1.15;

export function coneLength(guard, alarmLevel, shadowStrength = 0) {
  const shadowMul = 1 - (1 - TIDE_SHADOW.sightMul) * clamp(shadowStrength, 0, 1);
  return guard.props.coneLen * CONE_LENGTH_SCALE * (1 + alarmLevel * ALARM.coneBoost) * shadowMul;
}

export function coneFov(guard) {
  return (guard.props.fovDeg * Math.PI) / 180;
}

export function buildConePolygon(guard, level, alarmLevel, rays = 30, shadowStrength = 0) {
  const len = coneLength(guard, alarmLevel, shadowStrength);
  const fov = coneFov(guard);
  const start = guard.facing - fov / 2;
  const points = [{ x: guard.x, y: guard.y }];
  for (let i = 0; i <= rays; i += 1) {
    const angle = start + (fov * i) / rays;
    const d = level.grid.raycast(guard.x, guard.y, angle, len);
    points.push({
      x: guard.x + Math.cos(angle) * d,
      y: guard.y + Math.sin(angle) * d,
      dist: d,
      angle,
    });
  }
  return { len, fov, start, end: start + fov, points };
}

export function canSee(guard, px, py, level, alarmLevel, shadowStrength = 0) {
  const len = coneLength(guard, alarmLevel, shadowStrength);
  const dx = px - guard.x;
  const dy = py - guard.y;
  const distance = Math.hypot(dx, dy);
  if (distance > len) return { visible: false, dist: distance, len };
  if (distance < 0.001) return { visible: true, dist: 0, len };
  const angle = Math.atan2(dy, dx);
  const fov = coneFov(guard);
  if (Math.abs(angleDiff(guard.facing, angle)) > fov / 2) return { visible: false, dist: distance, len };
  if (!level.grid.lineClear(guard.x, guard.y, px, py)) return { visible: false, dist: distance, len };
  return { visible: true, dist: distance, len };
}

export function coneContains(guard, px, py, level, alarmLevel, shadowStrength = 0) {
  return canSee(guard, px, py, level, alarmLevel, shadowStrength).visible;
}

export function exposureLabel(exposure) {
  if (exposure < 0.25) return 'SHADOW';
  if (exposure < 0.65) return 'DIM';
  return 'LIT';
}

export function visibilityRatio(guard, px, py, level, alarmLevel, shadowStrength = 0) {
  const len = coneLength(guard, alarmLevel, shadowStrength);
  return clamp(1 - Math.hypot(px - guard.x, py - guard.y) / len, 0, 1);
}
