// Guard state machine: patrol, suspicion, investigation, chase, return and collar.
import { KINDS } from './data/keepers.js';
import { GUARD, ALARM } from './config.js';
import { angleDiff, dist, moveAngle } from './math.js';
import { createPatrolState, updatePatrol, nearestRoutePoint } from './patrol.js';
import { canSee } from './vision.js';
import { visualSuspicionRate, addSuspicion, decaySuspicion, SUSPICION } from './suspicion.js';
import { exposureAt } from './light.js';
import { shadowAt } from './tideShadow.js';

export function createGuard(spawn, index = 0) {
  return {
    id: spawn.keeperId,
    name: spawn.name,
    kind: spawn.kind,
    props: KINDS[spawn.kind],
    x: spawn.x,
    y: spawn.y,
    facing: spawn.facing,
    radius: GUARD.radius,
    state: 'patrol',
    suspicion: 0,
    peakSuspicion: 0,
    lastSeen: null,
    lostTimer: 0,
    investigate: null,
    alertPing: 0,
    learnedNotice: 0,
    nearMissArmed: false,
    nearMissDone: false,
    speedMul: 1,
    seed: index * 1.73,
    patrol: createPatrolState(spawn),
    collars: 0,
  };
}

function moveToward(guard, target, speed, dt, level, turnMul = 1) {
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.01) return false;
  const targetAngle = Math.atan2(dy, dx);
  guard.facing = moveAngle(guard.facing, targetAngle, guard.props.turnRate * turnMul * dt);
  const diff = Math.abs(angleDiff(guard.facing, targetAngle));
  if (diff > 1.1) return false;
  const step = speed * dt * Math.max(0.3, Math.cos(diff));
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

function alertGuard(guard, world) {
  if (guard.state === 'alerted') return;
  guard.state = 'alerted';
  guard.suspicion = 100;
  guard.peakSuspicion = 100;
  guard.nearMissArmed = false;
  guard.lostTimer = 0;
  guard.investigate = null;
  guard.alertPing = 1.5;
  guard.lastSeen = { x: world.player.x, y: world.player.y };
  world.raiseAlarm(guard);
}

function successNearMiss(guard, world) {
  const peak = Math.max(guard.peakSuspicion || 0, guard.suspicion);
  guard.nearMissArmed = false;
  guard.nearMissDone = true;
  guard.state = 'patrol';
  guard.lostTimer = 0;
  guard.patrol.pauseTimer = 0.6;
  guard.patrol.learnedCooldown = 2;
  guard.peakSuspicion = guard.suspicion;
  world.onNearMiss(guard, peak);
}

function updateAlerted(guard, world, dt, visible) {
  const player = world.player;
  const level = world.level;
  if (visible) {
    guard.lastSeen = { x: player.x, y: player.y };
    guard.lostTimer = 0;
  } else {
    guard.lostTimer += dt;
  }
  if (guard.lostTimer > GUARD.chaseGiveUp) {
    guard.state = 'return';
    guard.suspicion = 55;
    guard.peakSuspicion = 55;
    guard.lostTimer = 0;
    guard.investigate = null;
    return;
  }
  const target = guard.lastSeen || { x: player.x, y: player.y };
  const d = dist(guard.x, guard.y, target.x, target.y);
  if (d > 4) {
    moveToward(guard, target, guard.props.speed * 1.5 * guard.speedMul, dt, level, 1.4);
  }
  const pd = dist(guard.x, guard.y, player.x, player.y);
  if (pd < GUARD.collarRange && level.grid.lineClear(guard.x, guard.y, player.x, player.y)) {
    world.collarPlayer(guard);
  }
}

function updateSuspicious(guard, world, dt, visible) {
  const player = world.player;
  const level = world.level;
  const target = guard.lastSeen || { x: player.x, y: player.y };
  const dx = target.x - guard.x;
  const dy = target.y - guard.y;
  const d = Math.hypot(dx, dy);
  if (visible) {
    guard.facing = moveAngle(guard.facing, Math.atan2(dy, dx), guard.props.turnRate * dt);
    return;
  }
  if (guard.lostTimer > 0.35 && d > 6) {
    moveToward(guard, target, guard.props.speed * 0.58 * guard.speedMul, dt, level, 1);
  } else {
    guard.facing = moveAngle(guard.facing, Math.atan2(dy, dx), guard.props.turnRate * dt);
  }
}

function updateInvestigate(guard, world, dt, visible) {
  const inv = guard.investigate;
  if (!inv) {
    guard.state = 'return';
    return;
  }
  inv.elapsed = (inv.elapsed || 0) + dt;
  if (inv.elapsed > 8) {
    guard.investigate = null;
    guard.state = 'return';
    return;
  }
  const d = dist(guard.x, guard.y, inv.x, inv.y);
  if (d > 6) {
    moveToward(guard, inv, guard.props.speed * 0.95 * guard.speedMul, dt, world.level, 1);
  } else {
    inv.timer += dt;
    guard.facing += Math.sin(world.time * 3.2 + guard.seed) * 0.9 * dt;
    if (inv.timer >= inv.duration) {
      guard.investigate = null;
      guard.state = 'return';
    }
  }
}

function updateReturn(guard, world, dt) {
  const wp = guard.patrol.route[guard.patrol.index];
  const d = dist(guard.x, guard.y, wp.x, wp.y);
  if (d < 5) {
    guard.state = 'patrol';
    guard.patrol.pauseTimer = 0.3;
    return;
  }
  moveToward(guard, wp, guard.props.speed * 0.95 * guard.speedMul, dt, world.level, 1);
}

export function updateGuard(guard, world, dt) {
  guard.speedMul = 1 + world.alarm.level * ALARM.speedBoost;
  guard.alertPing = Math.max(0, guard.alertPing - dt);
  guard.learnedNotice = Math.max(0, guard.learnedNotice - dt);

  const player = world.player;
  const level = world.level;
  const guardShadow = shadowAt(guard.x, guard.y, world.time);
  const playerShadow = shadowAt(player.x, player.y, world.time);
  const see = canSee(guard, player.x, player.y, level, world.alarm.level, guardShadow.strength);
  const visible = see.visible;
  const exposure = exposureAt(level, player.x, player.y, world.time, playerShadow.strength);

  if (guard.state === 'alerted') {
    updateAlerted(guard, world, dt, visible);
    return;
  }

  if (visible) {
    const rate = visualSuspicionRate(guard, see.dist, see.len, exposure, world.alarm.level, player);
    addSuspicion(guard, rate * dt);
    guard.lastSeen = { x: player.x, y: player.y };
    guard.lostTimer = 0;
    if (guard.suspicion >= SUSPICION.nearMiss) guard.nearMissArmed = true;
    if (guard.suspicion >= SUSPICION.alert) {
      alertGuard(guard, world);
      return;
    }
    if (guard.state !== 'suspicious' && guard.suspicion >= SUSPICION.uneasy) {
      guard.state = 'suspicious';
      guard.investigate = null;
      guard.patrol.pauseTimer = 0.3;
      guard.alertPing = 1.0;
    }
  } else if (guard.state === 'suspicious') {
    guard.lostTimer += dt;
    decaySuspicion(guard, dt);
    if (guard.nearMissArmed && !guard.nearMissDone && guard.suspicion <= SUSPICION.recover) {
      successNearMiss(guard, world);
      return;
    }
    if (guard.suspicion <= 0.5 || guard.lostTimer > 4.5) {
      guard.state = 'patrol';
      guard.lostTimer = 0;
      guard.nearMissArmed = false;
      guard.peakSuspicion = guard.suspicion;
      guard.patrol.pauseTimer = 0.45;
      guard.patrol.learnedCooldown = 2;
    }
  } else {
    decaySuspicion(guard, dt);
  }

  if (guard.state === 'suspicious') {
    updateSuspicious(guard, world, dt, visible);
  } else if (guard.state === 'investigate') {
    updateInvestigate(guard, world, dt, visible);
  } else if (guard.state === 'return') {
    updateReturn(guard, world, dt);
  } else {
    const stops = world.learning ? world.learning.stopsForRoute(guard.patrol.route) : [];
    updatePatrol(guard, dt, level, world.rng, stops);
  }
}

export function guardStateLabel(guard) {
  if (guard.state === 'alerted') return 'CHASE';
  if (guard.state === 'suspicious') return 'SUSPICIOUS';
  if (guard.state === 'investigate') return 'INVESTIGATE';
  if (guard.state === 'return') return 'RETURN';
  if (guard.learnedNotice > 0) return 'LEARNED STOP';
  return 'PATROL';
}
