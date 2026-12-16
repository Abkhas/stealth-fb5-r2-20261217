// Boot and the one loop: title, live round, pause and result. Input is read every frame,
// the world advances in fixed 1/60 s steps, and the renderer paints the 1024x640 frame.
// ?shot=title|play|alarm|result stages a deterministic scene for screenshots.
import { VIEW, STEP, MAX_FRAME, TOOLS, SAVE_KEY } from './config.js';
import { ROUNDS } from './data/rounds.js';
import { World } from './world.js';
import { Input } from './input.js';
import { AudioEngine } from './audio.js';
import { buyTool, useTool } from './tools.js';
import { renderFrame } from './render/index.js';
import { TOOLBAR, titleLayout, resultButtons, pauseButtons } from './render/hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const audio = new AudioEngine();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1;

function defaultSave() {
  return { lastRound: 0, stars: Array(ROUNDS.length).fill(0), muted: false, learning: null };
}

function loadSave() {
  const base = defaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const data = JSON.parse(raw);
    return {
      ...base,
      ...data,
      stars: Array.isArray(data.stars) ? base.stars.map((_, i) => Number(data.stars[i]) || 0) : base.stars,
    };
  } catch {
    return base;
  }
}

function persistSave() {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Private windows keep progress for this visit only.
  }
}

let save = loadSave();
let clock = 0;
let mode = 'title';
let paused = false;
let world = null;
let demoWorld = new World(2, { seed: 5 });
let resultRecorded = false;
let ui = { time: 0, hoverKey: null, hoverToolId: null, paused: false, mouseActive: false };

audio.setMuted(Boolean(save.muted));

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function startRound(index) {
  const safeIndex = Math.max(0, Math.min(ROUNDS.length - 1, index));
  const learning = world ? world.serializeLearning() : save.learning;
  world = new World(safeIndex, { learning, seed: seed + safeIndex * 17 });
  paused = false;
  resultRecorded = false;
  mode = 'game';
  ui.paused = false;
  ui.hoverKey = null;
  ui.hoverToolId = null;
  save.learning = world.serializeLearning();
  persistSave();
  announce(`Round ${world.round.id} of ${ROUNDS.length}: ${world.round.name}. Steal three tide charts, bank two, cast off at the skiff.`);
}

function goTitle() {
  if (world) {
    demoWorld = world;
    save.learning = world.serializeLearning();
    persistSave();
  }
  paused = false;
  mode = 'title';
  ui.paused = false;
  ui.hoverKey = null;
  ui.hoverToolId = null;
  announce('Blindeye Auction. Pick a round and press Enter or click Start.');
}

function recordResult() {
  if (resultRecorded || !world || !world.result) return;
  resultRecorded = true;
  const result = world.result;
  if (result.status === 'castoff') {
    const prev = save.stars[world.roundIndex] || 0;
    save.stars[world.roundIndex] = Math.max(prev, result.stars);
    save.lastRound = Math.min(ROUNDS.length - 1, world.roundIndex + 1);
  }
  save.learning = world.serializeLearning();
  persistSave();
  announce(result.status === 'castoff'
    ? `Cast off. Score ${result.score}, par ${result.par}, ${result.stars} stars.`
    : `Round failed: ${result.reason}. Score ${result.score}.`);
}

function flushSound() {
  if (!world) return;
  while (world.sfx.length > 0) audio.play(world.sfx.shift());
}

function toggleMute() {
  audio.setMuted(!audio.muted);
  save.muted = audio.muted;
  persistSave();
  if (world) world.toast(audio.muted ? 'SOUND MUTED' : 'SOUND ON', 'info');
}

function aimAt(snap) {
  if (!world) return snap.aimAngle;
  if (snap.mouseActive) {
    snap.aimAngle = Math.atan2(snap.mouse.y - world.player.y, snap.mouse.x - world.player.x);
  } else {
    snap.aimAngle = world.player.aim;
  }
  return snap.aimAngle;
}

function handleToolbarClick(point) {
  for (const card of TOOLBAR) {
    if (!inside(point, card)) continue;
    if (inside(point, card.buy)) {
      buyTool(world, card.id);
    } else {
      world.tools.selected = card.id;
    }
    return true;
  }
  return false;
}

function updateHover(snap) {
  ui.hoverKey = null;
  ui.hoverToolId = null;
  if (!snap.mouseActive) return;
  const point = snap.screenMouse;
  if (mode === 'title') {
    const layout = titleLayout();
    if (inside(point, layout.start)) ui.hoverKey = 'start';
    for (const btn of layout.rounds) {
      if (inside(point, btn)) ui.hoverKey = btn.key;
    }
    return;
  }
  if (!world) return;
  if (mode === 'game' && paused) {
    for (const btn of pauseButtons()) if (inside(point, btn)) ui.hoverKey = btn.key;
    return;
  }
  if (world.status === 'playing') {
    for (const card of TOOLBAR) {
      if (!inside(point, card)) continue;
      ui.hoverToolId = card.id;
      ui.hoverKey = inside(point, card.buy) ? `buy:${card.id}` : `tool:${card.id}`;
    }
  } else {
    for (const btn of resultButtons(world)) if (inside(point, btn)) ui.hoverKey = btn.key;
  }
}

function handleTitle(snap, dt) {
  demoWorld.time += dt;
  demoWorld.updateEffects(dt);
  const click = snap.click;
  if (click) {
    const layout = titleLayout();
    if (inside(click, layout.start)) {
      startRound(save.lastRound || 0);
      return;
    }
    for (const btn of layout.rounds) {
      if (inside(click, btn)) {
        startRound(btn.roundIndex);
        return;
      }
    }
  }
  if (snap.confirmPressed) startRound(save.lastRound || 0);
}

function handlePaused(snap) {
  if (snap.pausePressed || snap.confirmPressed) {
    paused = false;
    ui.paused = false;
    announce('Resumed.');
    return;
  }
  if (snap.restartPressed) {
    startRound(world.roundIndex);
    return;
  }
  if (snap.titlePressed) {
    goTitle();
    return;
  }
  if (snap.click) {
    for (const btn of pauseButtons()) {
      if (!inside(snap.click, btn)) continue;
      if (btn.key === 'resume') {
        paused = false;
        ui.paused = false;
      } else if (btn.key === 'retry') {
        startRound(world.roundIndex);
      } else if (btn.key === 'title') {
        goTitle();
      }
      return;
    }
  }
}

function handleResult(snap) {
  recordResult();
  const click = snap.click;
  if (click) {
    for (const btn of resultButtons(world)) {
      if (!inside(click, btn)) continue;
      if (btn.key === 'next') startRound(world.roundIndex + 1);
      else if (btn.key === 'retry') startRound(world.roundIndex);
      else if (btn.key === 'title') goTitle();
      return;
    }
  }
  if (snap.titlePressed) {
    goTitle();
    return;
  }
  if (snap.restartPressed) {
    startRound(world.roundIndex);
    return;
  }
  if (snap.confirmPressed) {
    if (world.status === 'castoff' && world.roundIndex < ROUNDS.length - 1) startRound(world.roundIndex + 1);
    else startRound(world.roundIndex);
  }
}

function stepGame(snap, dt) {
  if (snap.pausePressed) {
    paused = true;
    ui.paused = true;
    announce('Paused. Press P to resume.');
    return;
  }
  if (snap.restartPressed) {
    startRound(world.roundIndex);
    return;
  }
  if (snap.titlePressed) {
    goTitle();
    return;
  }
  for (const toolIndex of snap.toolPressed) {
    const tool = TOOLS[toolIndex];
    if (tool) world.tools.selected = tool.id;
  }
  const aim = aimAt(snap);
  world.update(dt, snap);
  flushSound();
  if (world.status !== 'playing') {
    recordResult();
    return;
  }
  if (snap.buyPressed) buyTool(world, world.tools.selected);
  if (snap.usePressed) useTool(world, world.tools.selected, aim);
  if (snap.click) {
    if (inside(snap.click, { x: VIEW.playX, y: VIEW.playY, w: VIEW.playW, h: VIEW.playH })) {
      useTool(world, world.tools.selected, aim);
    } else if (handleToolbarClick(snap.click)) {
      // Toolbar click handled: card top selects, price strip buys.
    }
  }
  flushSound();
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(Math.max((now - lastTime) / 1000, 0), MAX_FRAME);
  lastTime = now;
  clock += dt;
  ui.time = clock;

  const snap = input.snapshot();
  ui.mouseActive = snap.mouseActive;
  if (snap.mutePressed) toggleMute();

  if (mode === 'title') {
    handleTitle(snap, dt);
  } else if (world) {
    if (paused) {
      handlePaused(snap);
    } else if (world.status === 'playing') {
      stepGame(snap, dt);
    } else {
      handleResult(snap);
    }
  }
  updateHover(snap);
  renderFrame(ctx, { mode, world, demoWorld, ui, save });
}

let lastTime = performance.now();

function runShot(name) {
  const scene = stageShot(name, { seed });
  mode = scene.mode;
  world = scene.world;
  demoWorld = scene.demoWorld || demoWorld;
  save = { ...save, ...(scene.save || {}) };
  ui = { ...ui, ...(scene.ui || {}) };
  paused = Boolean(scene.paused);
  let painted = 0;
  function paint() {
    renderFrame(ctx, { mode, world, demoWorld, ui, save });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

// Hooks for local playtesting and live screenshot capture.
window.__game = {
  startRound,
  goTitle,
  get mode() { return mode; },
  get paused() { return paused; },
  get world() { return world; },
  get save() { return save; },
  get demoWorld() { return demoWorld; },
  setPaused(value) { paused = Boolean(value); ui.paused = paused; },
  setHover(key, toolId = null) { ui.hoverKey = key; ui.hoverToolId = toolId; },
  press(code) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code }));
  },
};

window.addEventListener('pointerdown', () => { audio.ensure(); audio.resume(); }, { passive: true });
window.addEventListener('keydown', () => { audio.ensure(); audio.resume(); }, { passive: true });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'game' && world && world.status === 'playing' && !paused) {
    paused = true;
    ui.paused = true;
  }
});

if (shot) {
  runShot(shot);
} else {
  announce('Blindeye Auction. Pick a round and press Enter or click Start.');
  requestAnimationFrame(frame);
}
