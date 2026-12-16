// Moving tide-shadow band: a toroidal slanted swath that dims the runner and shortens keeper sight.
import { clamp } from './math.js';

export const TIDE_SHADOW = {
  period: 22,
  width: 168,
  slant: 0.18,
  sightMul: 0.62,
  exposureMul: 0.28,
  edgeFade: 26,
  playW: 600,
  playH: 512,
};

const PATH = TIDE_SHADOW.playW + TIDE_SHADOW.width;
const HALF = TIDE_SHADOW.width / 2;
const SWEEP = PATH / TIDE_SHADOW.period;

export function createTideShadow() {
  return {
    ...TIDE_SHADOW,
    centerX: -HALF,
    phase: 0,
    inside: false,
    strength: 0,
    timer: 0,
    sightMul: 1,
    exposureMul: 1,
  };
}

export function tideShadowCenter(time) {
  const wrapped = ((time % TIDE_SHADOW.period) + TIDE_SHADOW.period) % TIDE_SHADOW.period;
  return (wrapped / TIDE_SHADOW.period) * PATH - HALF;
}

export function shadowAt(x, y, time) {
  const centerX = tideShadowCenter(time);
  const u = x + TIDE_SHADOW.slant * (y - TIDE_SHADOW.playH / 2);
  const relative = (((u - centerX) % PATH) + PATH) % PATH;
  const inside = relative <= HALF || relative >= PATH - HALF;
  const d = Math.min(relative, PATH - relative);
  const strength = inside ? clamp((HALF - d) / TIDE_SHADOW.edgeFade, 0, 1) : 0;
  let timer = 0;
  if (inside) {
    timer = (relative <= HALF ? relative + HALF : relative - (PATH - HALF)) / SWEEP;
  } else {
    timer = (relative - HALF) / SWEEP;
  }
  return {
    centerX,
    relative,
    inside,
    strength,
    timer: Math.max(0, timer),
    sightMul: 1 - (1 - TIDE_SHADOW.sightMul) * strength,
    exposureMul: 1 - (1 - TIDE_SHADOW.exposureMul) * strength,
  };
}

export function updateTideShadow(state, time) {
  const centerX = tideShadowCenter(time);
  const wrapped = ((time % TIDE_SHADOW.period) + TIDE_SHADOW.period) % TIDE_SHADOW.period;
  state.centerX = centerX;
  state.phase = wrapped / TIDE_SHADOW.period;
  state.inside = false;
  state.strength = 0;
  state.timer = 0;
  state.sightMul = 1;
  state.exposureMul = 1;
  return state;
}

export function shadowTimer(x, y, time) {
  const s = shadowAt(x, y, time);
  return { inside: s.inside, timer: s.timer, strength: s.strength, centerX: s.centerX };
}
