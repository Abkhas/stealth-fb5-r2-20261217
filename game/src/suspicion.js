// Per-guard suspicion numbers, near-miss thresholds and readable tiers.
import { clamp } from './math.js';
import { GUARD, ALARM } from './config.js';

export const SUSPICION = {
  alert: 100,
  nearMiss: 50,
  recover: 25,
  uneasy: 28,
  suspicious: 50,
};

export function visualSuspicionRate(guard, dist, len, exposure, alarmLevel, player) {
  const closeness = clamp(1.28 - (dist / len) * 0.6, 0.55, 1.28);
  const light = 0.45 + exposure * 0.9;
  const stealth = player.sneaking ? 0.82 : 1.0;
  const grace = player.graceTimer > 0 ? 0.3 : 1.0;
  return GUARD.baseSuspicionRate * closeness * light * stealth * grace * (1 + alarmLevel * 0.12);
}

export function decaySuspicion(guard, dt) {
  const rate = guard.state === 'suspicious' ? 16 : GUARD.suspicionDecayFar;
  guard.suspicion = clamp(guard.suspicion - rate * dt, 0, 100);
  return guard.suspicion;
}

export function addSuspicion(guard, amount) {
  guard.suspicion = clamp(guard.suspicion + amount, 0, 100);
  guard.peakSuspicion = Math.max(guard.peakSuspicion || 0, guard.suspicion);
  return guard.suspicion;
}

export function suspicionTier(value) {
  if (value >= 100) return 'alert';
  if (value >= 50) return 'high';
  if (value >= 28) return 'uneasy';
  if (value >= 8) return 'low';
  return 'calm';
}

export function suspicionColor(value) {
  if (value >= 100) return '#e23d2e';
  if (value >= 50) return '#e85d3f';
  if (value >= 28) return '#d99a1e';
  return '#2b9d6f';
}

export function suspicionPercent(value) {
  return Math.round(clamp(value, 0, 100));
}

export function alarmSuspicionBoost(alarmLevel) {
  return 1 + alarmLevel * ALARM.coneBoost;
}
