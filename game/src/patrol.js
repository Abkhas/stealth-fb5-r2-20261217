// Ping-pong waypoint walking with pauses and learned incident stops.
import { angleDiff, dist, moveAngle } from './math.js';

export function createPatrolState(spawn) {
  return {
    route: spawn.route,
    index: 0,
    dir: 1,
    pauseTimer: spawn.initialPause || 0.5,
    learnedCooldown: 1.5,
    learnedPause: 0,
    lookTarget: spawn.facing,
    lastWaypoint: 0,
  };
}

export function updatePatrol(guard, dt, level, rng, learnedStops) {
  const p = guard.patrol;
  p.learnedCooldown = Math.max(0, p.learnedCooldown - dt);

  if (p.learnedPause > 0) {
    p.learnedPause -= dt;
    guard.facing = moveAngle(guard.facing, p.lookTarget, guard.props.turnRate * dt);
    if (p.learnedPause <= 0) p.pauseTimer = 0.25;
    return false;
  }

  if (p.pauseTimer > 0) {
    p.pauseTimer -= dt;
    return false;
  }

  if (learnedStops && learnedStops.length > 0 && p.learnedCooldown <= 0) {
    for (const stop of learnedStops) {
      if (dist(guard.x, guard.y, stop.x, stop.y) < 34) {
        p.pauseTimer = 1.5;
        p.learnedPause = 1.5;
        p.learnedCooldown = 7;
        p.lookTarget = Math.atan2(stop.y - guard.y, stop.x - guard.x);
        guard.learnedNotice = 1.6;
        return false;
      }
    }
  }

  const wp = p.route[p.index];
  const d = dist(guard.x, guard.y, wp.x, wp.y);
  if (d < 3.5) {
    if (p.route.length > 1) {
      if (p.index >= p.route.length - 1) p.dir = -1;
      else if (p.index <= 0) p.dir = 1;
      p.index += p.dir;
    }
    p.pauseTimer = rng.range(guard.props.pauseMin, guard.props.pauseMax);
    return false;
  }

  const targetAngle = Math.atan2(wp.y - guard.y, wp.x - guard.x);
  guard.facing = moveAngle(guard.facing, targetAngle, guard.props.turnRate * dt);
  const diff = Math.abs(angleDiff(guard.facing, targetAngle));
  if (diff < 0.8) {
    const speed = guard.props.speed * guard.speedMul;
    const step = speed * dt * Math.max(0.2, Math.cos(diff));
    const moved = level.grid.moveCircle(
      guard.x,
      guard.y,
      Math.cos(guard.facing) * step,
      Math.sin(guard.facing) * step,
      guard.radius,
    );
    guard.x = moved.x;
    guard.y = moved.y;
    return true;
  }
  return false;
}

export function nearestRoutePoint(route, x, y) {
  let best = route[0];
  let bestD = Infinity;
  for (const point of route) {
    const d = dist(x, y, point.x, point.y);
    if (d < bestD) {
      bestD = d;
      best = point;
    }
  }
  return { point: best, distance: bestD };
}
