// Alarm levels, lockdown escape timer and calm-down decay.
import { ALARM } from './config.js';

export function createAlarmState() {
  return {
    level: 0,
    lockdown: ALARM.lockdown,
    lockdownActive: false,
    sinceRaise: 0,
    decayTimer: 0,
    totalRaises: 0,
    expired: false,
  };
}

export function raiseAlarm(alarm, amount = 1) {
  const wasZero = alarm.level === 0;
  alarm.level = Math.min(ALARM.max, alarm.level + amount);
  if (!alarm.lockdownActive) {
    alarm.lockdownActive = true;
    alarm.lockdown = ALARM.lockdown;
  }
  alarm.decayTimer = 0;
  alarm.sinceRaise = 0;
  alarm.totalRaises += 1;
  return { raised: true, wasZero, level: alarm.level };
}

export function updateAlarm(alarm, dt) {
  if (alarm.level <= 0) {
    alarm.sinceRaise = 0;
    return { expired: false, decayed: false };
  }
  alarm.sinceRaise += dt;
  alarm.decayTimer += dt;
  let decayed = false;
  if (alarm.decayTimer >= ALARM.decayDelay) {
    alarm.decayTimer = 0;
    alarm.level = Math.max(0, alarm.level - 1);
    decayed = true;
  }
  if (alarm.lockdownActive) {
    alarm.lockdown = Math.max(0, alarm.lockdown - dt);
    if (alarm.lockdown <= 0) {
      alarm.expired = true;
      return { expired: true, decayed };
    }
  }
  return { expired: false, decayed };
}

export function alarmSpeedMultiplier(alarm) {
  return 1 + alarm.level * ALARM.speedBoost;
}
