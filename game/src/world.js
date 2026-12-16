// Round simulation: ties player, guards, tools, noise, alarm, loot and scoring together.
import { ROUNDS } from './data/rounds.js';
import { buildLevel } from './level.js';
import { makeRng } from './random.js';
import { createPlayer, updatePlayer, resetPlayerAtStart } from './player.js';
import { createGuard, updateGuard } from './guardAI.js';
import { createToolState, updateTools } from './tools.js';
import { createAlarmState, raiseAlarm as raiseAlarmState, updateAlarm } from './alarm.js';
import { PatrolLearning } from './patrolLearning.js';
import { updateNoiseRings, emitNoise as emitNoiseEvent } from './noise.js';
import {
  carriedCharts, bankedCharts, carriedWeight, carriedValue, bankedValue,
  lossMultiplier, exactLoss, canCastOff, bankAll, loseCarried, starsFor, formatMoney,
} from './loot.js';
import { REQUIRED_CHARTS, STIPEND, PLAYER, ALARM } from './config.js';
import { dist } from './math.js';
import { createTideShadow, updateTideShadow, shadowAt } from './tideShadow.js';

const FAIL_TEXT = {
  bell: 'THE TIDE BELL RANG - THE ARCHIVE FLOODED',
  lockdown: 'LOCKDOWN CLOSED THE HARBOR - ESCAPE TIMER EXPIRED',
  collar: 'THREE COLLARS - THE KEEPERS ESCORTED YOU OUT',
};

export class World {
  constructor(roundIndex = 0, options = {}) {
    this.roundIndex = Math.max(0, Math.min(ROUNDS.length - 1, roundIndex));
    this.round = ROUNDS[this.roundIndex];
    this.level = buildLevel(this.round);
    this.player = createPlayer(this.level);
    this.guards = this.level.guardSpawns.map((spawn, index) => createGuard(spawn, index));
    this.charts = this.level.charts;
    this.tools = createToolState();
    this.alarm = createAlarmState();
    this.tideShadow = createTideShadow();
    this.nearMissBanner = null;
    this.learning = options.learning instanceof PatrolLearning ? options.learning : new PatrolLearning(options.learning || null);
    this.rng = makeRng(`world-${this.round.id}-${options.seed || 1}`);
    this.time = 0;
    this.bellRemaining = this.round.bell;
    this.bellWarned = false;
    this.status = 'playing';
    this.result = null;
    this.purse = STIPEND;
    this.bankedValue = 0;
    this.bonus = 0;
    this.nearMisses = 0;
    this.collars = 0;
    this.strikes = 0;
    this.maskedNoise = 0;
    this.stats = {
      steps: 0, noises: 0, throws: 0, clatter: 0, foghorns: 0, snuffs: 0,
      quietUses: 0, reveals: 0, spent: 0, chartsPicked: 0, banked: 0, fines: 0, collars: 0, nearMisses: 0,
    };
    this.noiseRings = [];
    this.clatterPops = [];
    this.lampPuffs = [];
    this.toasts = [];
    this.foghornPulse = 0;
    this.flash = 0;
    this.flashTone = 'ok';
    this.shake = 0;
    this.mouse = { x: 300, y: 256 };
    this.aimAngle = -Math.PI / 2;
    this.castOffAt = 0;
    this.failAt = 0;
    this.sfx = [];
  }

  sound(name) {
    this.sfx.push(name);
  }

  get score() {
    return this.purse + this.bankedValue + this.bonus;
  }

  get carriedCount() {
    return carriedCharts(this.charts).length;
  }

  get bankedCount() {
    return bankedCharts(this.charts).length;
  }

  get seenPercent() {
    let max = 0;
    for (const guard of this.guards) {
      if (guard.suspicion > max) max = guard.suspicion;
    }
    return Math.round(max * 10) / 10;
  }

  breakdown() {
    const mult = lossMultiplier(this.alarm.level);
    const shadow = shadowAt(this.player.x, this.player.y, this.time);
    return {
      purse: this.purse,
      bankedValue: this.bankedValue,
      bonus: this.bonus,
      par: this.round.par,
      score: this.score,
      stars: starsFor(this.score, this.round.par),
      carriedValue: carriedValue(this.charts),
      carriedWeight: carriedWeight(this.charts),
      lossMult: mult,
      exactLoss: exactLoss(this.charts, this.alarm.level),
      bankedCount: this.bankedCount,
      carriedCount: this.carriedCount,
      required: REQUIRED_CHARTS,
      alarmLevel: this.alarm.level,
      lockdown: this.alarm.lockdown,
      bellRemaining: this.bellRemaining,
      seenPercent: this.seenPercent,
      shadow: {
        inside: shadow.inside,
        strength: shadow.strength,
        timer: shadow.timer,
        sightMul: shadow.sightMul,
      },
      shadowTimer: shadow.timer,
      nearMissBanner: this.nearMissBanner ? { ...this.nearMissBanner } : null,
    };
  }

  toast(text, tone = 'info') {
    this.toasts.push({ text, tone, t: 0, life: 2.8 });
    if (this.toasts.length > 5) this.toasts.shift();
  }

  emitNoise(noise) {
    return emitNoiseEvent(this, noise);
  }

  updateEffects(dt) {
    updateNoiseRings(this, dt);
    for (const puff of this.lampPuffs) puff.t += dt;
    this.lampPuffs = this.lampPuffs.filter((puff) => puff.t < puff.life);
    for (const pop of this.clatterPops) pop.t += dt;
    this.clatterPops = this.clatterPops.filter((pop) => pop.t < pop.life);
    for (const toast of this.toasts) toast.t += dt;
    this.toasts = this.toasts.filter((toast) => toast.t < toast.life);
    if (this.foghornPulse > 0) this.foghornPulse = Math.max(0, this.foghornPulse - dt * 0.8);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.nearMissBanner) {
      this.nearMissBanner.t += dt;
      if (this.nearMissBanner.t >= this.nearMissBanner.life) this.nearMissBanner = null;
    }
  }

  update(dt, input) {
    this.mouse = input.mouse;
    this.aimAngle = input.aimAngle;
    this.updateEffects(dt);
    if (this.status !== 'playing') return;

    this.time += dt;
    updateTideShadow(this.tideShadow, this.time);
    this.bellRemaining -= dt;
    if (this.bellRemaining <= 0) {
      this.bellRemaining = 0;
      this.fail('bell');
      return;
    }
    if (!this.bellWarned && this.bellRemaining <= 15) {
      this.bellWarned = true;
      this.sound('bell');
      this.toast('TIDE BELL: 15 SECONDS TO CAST OFF', 'warn');
    }

    updatePlayer(this, dt, input);
    updateTools(this, dt);

    for (const guard of this.guards) {
      updateGuard(guard, this, dt);
      if (this.status !== 'playing') break;
    }
    if (this.status !== 'playing') return;

    const alarmResult = updateAlarm(this.alarm, dt);
    if (alarmResult.decayed) this.toast(`ALARM CALMING - LEVEL ${this.alarm.level}`, 'ok');
    if (alarmResult.expired) {
      this.fail('lockdown');
      return;
    }

    if (input.interactPressed) this.tryInteract();
  }

  raiseAlarm(guard) {
    const res = raiseAlarmState(this.alarm, 1);
    this.flash = 0.55;
    this.flashTone = 'alarm';
    this.shake = 9;
    this.sound('alarm');
    this.toast(`ALARM ${this.alarm.level}/${ALARM.max} - LOCKDOWN ${Math.ceil(this.alarm.lockdown)}s`, 'alarm');
    if (guard && this.learning) {
      const px = this.player.x;
      const py = this.player.y;
      if (!this.level.grid.pointBlocked(px, py)) this.learning.record(px, py, 'alert');
    }
    return res;
  }

  onNearMiss(guard, peak = null) {
    this.nearMisses += 1;
    this.stats.nearMisses = this.nearMisses;
    this.bonus += PLAYER.nearMissBonus;
    this.flash = 0.35;
    this.flashTone = 'ok';
    this.sound('near');
    const peakValue = Math.round(peak ?? guard?.peakSuspicion ?? guard?.suspicion ?? 0);
    const currentValue = Math.round(guard?.suspicion ?? 0);
    this.nearMissBanner = {
      guardName: guard?.name || 'KEEPER',
      peak: peakValue,
      current: currentValue,
      bonus: PLAYER.nearMissBonus,
      t: 0,
      life: 3.6,
    };
    this.toast(`NEAR MISS +$${PLAYER.nearMissBonus} - ${guard?.name || 'KEEPER'} ${peakValue}% → ${currentValue}%`, 'ok');
    if (guard && this.learning) {
      const px = this.player.x;
      const py = this.player.y;
      if (!this.level.grid.pointBlocked(px, py)) this.learning.record(px, py, 'near-miss');
    }
  }

  collarPlayer(guard) {
    if (this.status !== 'playing' || this.player.graceTimer > 0) return;
    const mult = lossMultiplier(this.alarm.level);
    const lost = loseCarried(this.charts);
    const fine = lost.value * mult;
    this.purse = Math.max(0, this.purse - fine);
    this.strikes += 1;
    this.collars += 1;
    this.stats.collars = this.collars;
    this.stats.fines += fine;
    guard.collars += 1;
    guard.state = 'return';
    guard.suspicion = 35;
    guard.peakSuspicion = 35;
    guard.nearMissArmed = false;
    guard.lostTimer = 0;
    guard.investigate = null;
    guard.patrol.pauseTimer = 0.5;
    this.player.graceTimer = PLAYER.grace;
    this.player.hurtFlash = 0.6;
    resetPlayerAtStart(this);
    this.shake = 12;
    this.flash = 0.65;
    this.flashTone = 'alarm';
    this.sound('collar');
    if (this.learning && !this.level.grid.pointBlocked(guard.x, guard.y)) {
      this.learning.record(guard.x, guard.y, 'collar');
    }
    raiseAlarmState(this.alarm, 1);
    const lostText = lost.count > 0
      ? `COLLARED! LOST $${lost.value} CARRIED + FINE $${formatMoney(fine)} (${formatMoney(lost.value)} × ${mult})`
      : `COLLARED! STRIKE ${this.strikes}/${PLAYER.strikes}`;
    this.toast(lostText, 'alarm');
    if (this.strikes >= PLAYER.strikes) this.fail('collar');
  }

  tryInteract() {
    if (this.status !== 'playing') return false;
    const skiff = this.level.skiff;
    const d = dist(this.player.x, this.player.y, skiff.x, skiff.y);
    if (d > 54) {
      this.toast('BANK AND CAST OFF AT THE SKIFF (TOP LEFT)', 'info');
      return false;
    }
    if (this.carriedCount > 0) return this.bank();
    if (canCastOff(this.charts)) return this.castOff();
    const need = REQUIRED_CHARTS - this.bankedCount;
    this.toast(`NEED ${need} MORE BANKED CHART${need > 1 ? 'S' : ''} TO CAST OFF`, 'warn');
    return false;
  }

  bank() {
    const res = bankAll(this.charts);
    if (res.count === 0) {
      this.toast('NOTHING CARRIED TO BANK', 'warn');
      return false;
    }
    this.bankedValue += res.value;
    this.stats.banked += res.count;
    this.flash = 0.3;
    this.flashTone = 'ok';
    this.sound('bank');
    this.toast(`BANKED ${res.count} CHART${res.count > 1 ? 'S' : ''} +$${res.value} - SAFE FROM COLLAR`, 'ok');
    return true;
  }

  castOff() {
    if (!canCastOff(this.charts)) {
      this.toast(`BANK ${REQUIRED_CHARTS} CHARTS TO CAST OFF`, 'warn');
      return false;
    }
    const score = this.score;
    const stars = starsFor(score, this.round.par);
    this.status = 'castoff';
    this.castOffAt = this.time;
    this.flash = 0.6;
    this.flashTone = 'ok';
    this.sound('castoff');
    this.result = {
      status: 'castoff',
      reason: 'castoff',
      round: this.round.id,
      score,
      par: this.round.par,
      stars,
      time: this.time,
      breakdown: this.breakdown(),
      stats: { ...this.stats },
      nearMisses: this.nearMisses,
      collars: this.collars,
      maskedNoise: this.maskedNoise,
    };
    return true;
  }

  fail(reason) {
    if (this.status !== 'playing') return;
    this.status = 'failed';
    this.failAt = this.time;
    this.flash = 0.7;
    this.flashTone = 'alarm';
    this.sound('fail');
    this.result = {
      status: 'failed',
      reason,
      round: this.round.id,
      score: this.score,
      par: this.round.par,
      stars: 0,
      time: this.time,
      breakdown: this.breakdown(),
      stats: { ...this.stats },
      nearMisses: this.nearMisses,
      collars: this.collars,
      maskedNoise: this.maskedNoise,
    };
    this.toast(FAIL_TEXT[reason] || 'ROUND FAILED', 'alarm');
  }

  promptText() {
    if (this.status !== 'playing') return '';
    const skiff = this.level.skiff;
    const d = dist(this.player.x, this.player.y, skiff.x, skiff.y);
    if (d <= 54) {
      if (this.carriedCount > 0) return 'E: BANK CARRIED CHARTS';
      if (canCastOff(this.charts)) return 'E: CAST OFF';
      return `BANK ${REQUIRED_CHARTS} CHARTS TO CAST OFF`;
    }
    return '';
  }

  serializeLearning() {
    return this.learning.serialize();
  }
}
