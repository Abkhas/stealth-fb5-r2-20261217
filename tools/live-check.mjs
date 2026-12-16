// Drives the real page in headless Chrome through CDP with keyboard and mouse events.
// Run the local server first: node serve.ts --port 8471
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.GAME_URL || 'http://127.0.0.1:8471/';
const PORT = 9333;
const profile = join(process.cwd(), '.tmp', `chrome-live-${process.pid}`);
mkdirSync(profile, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (!msg.id) return;
      const pending = this.pending.get(msg.id);
      if (!pending) return;
      this.pending.delete(msg.id);
      if (msg.error) pending.reject(new Error(`${msg.error.code}: ${msg.error.message}`));
      else pending.resolve(msg.result);
    });
  }

  open() {
    return new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', () => reject(new Error('CDP websocket failed')), { once: true });
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function waitFor(fn, timeout = 6000, label = 'condition') {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeout) {
    try {
      last = await fn();
      if (last) return last;
    } catch (err) {
      last = err.message;
    }
    await sleep(60);
  }
  throw new Error(`timeout waiting for ${label} (last: ${JSON.stringify(last)})`);
}

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--mute-audio',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-background-timer-throttling',
  '--disable-renderer-backgrounding',
  '--disable-backgrounding-occluded-windows',
  '--window-size=1024,640',
  '--force-device-scale-factor=1',
  `--remote-debugging-port=${PORT}`,
  '--remote-allow-origins=*',
  `--user-data-dir=${profile}`,
  'about:blank',
], { stdio: 'ignore' });

let cdp;
const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`);
};

try {
  const version = await waitFor(async () => {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    return res.ok ? res.json() : null;
  }, 8000, 'chrome debug endpoint');
  const targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = targets.find((target) => target.type === 'page');
  if (!page) throw new Error('no page target');
  cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.open();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.bringToFront');

  const evaluate = async (expression) => {
    const res = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || 'evaluate failed');
    return res.result.value;
  };
  const state = () => evaluate(`(() => {
    const g = window.__game;
    if (!g) return null;
    const w = g.world;
    return {
      mode: g.mode, paused: g.paused,
      round: w ? w.roundIndex : null, status: w ? w.status : null,
      x: w ? w.player.x : null, y: w ? w.player.y : null,
      time: w ? w.time : null, purse: w ? w.purse : null,
      inv: w ? { ...w.tools.inventory } : null,
      selected: w ? w.tools.selected : null,
      active: w ? { ...w.tools.active } : null,
      stats: w ? { ...w.stats } : null,
      banked: w ? w.bankedCount : null, carried: w ? w.carriedCount : null,
      result: w && w.result ? { status: w.result.status, score: w.result.score, stars: w.result.stars, time: w.result.time } : null,
      save: g.save ? { lastRound: g.save.lastRound, stars: [...g.save.stars], muted: g.save.muted } : null,
      stored: localStorage.getItem('blindege-auction-save-v1'),
    };
  })()`);

  const key = async (code, keyName, vk, hold = 50) => {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(hold);
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: keyName, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(140);
  };
  const move = (x, y) => cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 });
  const click = async (x, y) => {
    await move(x, y);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
    await sleep(50);
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
    await sleep(220);
  };

  await cdp.send('Page.navigate', { url: BASE });
  await waitFor(async () => evaluate('Boolean(window.__game && document.readyState === "complete")'), 8000, 'game boot');
  await sleep(250);

  let s = await state();
  check('boots to title', s.mode === 'title', JSON.stringify({ mode: s.mode }));
  await click(512, 270);
  s = await waitFor(async () => { const v = await state(); return v.mode === 'game' ? v : null; }, 3000, 'start round');
  check('start button enters round 1', s.mode === 'game' && s.round === 0 && s.status === 'playing', `round ${s.round + 1}`);
  check('starter kit stocks 6 tools', Object.values(s.inv).length === 6 && Object.values(s.inv).every((n) => n === 1), JSON.stringify(s.inv));

  const x0 = s.x;
  await key('KeyD', 'd', 68, 550);
  s = await state();
  check('holding D moves the player', s.x > x0 + 20, `x ${x0.toFixed(1)} -> ${s.x.toFixed(1)}`);

  await key('KeyP', 'p', 80);
  s = await state();
  check('P pauses', s.paused === true, `paused ${s.paused}`);
  await key('KeyP', 'p', 80);
  s = await state();
  check('P resumes', s.paused === false, `paused ${s.paused}`);

  await key('Digit1', '1', 49);
  await key('KeyB', 'b', 66);
  s = await state();
  check('B buys selected clicker', s.purse === 38 && s.inv.clicker === 2, `purse ${s.purse}, clicker ${s.inv.clicker}`);

  await move(520, 300);
  await key('Space', ' ', 32);
  await sleep(180);
  s = await state();
  check('Space throws clicker at cursor', s.inv.clicker === 1 && s.stats.throws === 1, `throws ${s.stats.throws}`);

  await key('Digit3', '3', 51);
  await key('KeyB', 'b', 66);
  await key('Space', ' ', 32);
  s = await state();
  check('foghorn buys and masks noise', s.inv.foghorn === 1 && s.stats.foghorns === 1 && s.active.foghorn > 0, `active ${s.active.foghorn.toFixed(1)}s`);

  await key('KeyM', 'm', 77);
  s = await state();
  const muted = s.save.muted;
  await key('KeyM', 'm', 77);
  s = await state();
  check('M toggles mute and persists it', muted === true && s.save.muted === false, `muted ${muted} -> ${s.save.muted}`);

  await key('KeyT', 't', 84);
  s = await waitFor(async () => { const v = await state(); return v.mode === 'title' ? v : null; }, 2000, 'T to title');
  check('T returns to title during live play', s.mode === 'title', `mode ${s.mode}`);

  await click(320, 357);
  s = await waitFor(async () => { const v = await state(); return v.mode === 'game' && v.round === 1 ? v : null; }, 2500, 'round 2 pick');
  check('title round button starts round 2', s.round === 1 && s.status === 'playing', `round ${s.round + 1}`);

  // Toolbar buy strip is a real mouse click: Clicker card buy strip center (232, 628).
  await click(232, 628);
  s = await state();
  check('toolbar buy strip buys with mouse', s.purse === 38 && s.inv.clicker === 2, `purse ${s.purse}, clicker ${s.inv.clicker}`);

  // Put the player at the skiff with the round's charts, then bank and cast off with real E presses.
  await evaluate(`(() => {
    const w = window.__game.world;
    for (const c of w.charts) c.state = 'carried';
    w.player.x = w.level.skiff.x + 18;
    w.player.y = w.level.skiff.y + 8;
  })()`);
  await sleep(120);
  await key('KeyE', 'e', 69);
  s = await state();
  check('E banks carried charts at the skiff', s.banked === 3 && s.carried === 0, `banked ${s.banked}, carried ${s.carried}`);

  await key('KeyE', 'e', 69);
  s = await waitFor(async () => { const v = await state(); return v.status === 'castoff' ? v : null; }, 2500, 'cast off');
  check('second E casts off and records result', s.status === 'castoff' && s.result && s.result.status === 'castoff', `score ${s.result?.score}, stars ${s.result?.stars}`);

  await key('Enter', 'Enter', 13);
  s = await waitFor(async () => { const v = await state(); return v.mode === 'game' && v.round === 2 && v.status === 'playing' ? v : null; }, 2500, 'next round');
  check('Enter advances to next round', s.round === 2 && s.status === 'playing', `round ${s.round + 1}`);
  check('result persisted to save and localStorage', s.save.stars[1] >= 1 && s.save.lastRound === 2 && Boolean(s.stored && s.stored.includes('"stars"')), `stars ${JSON.stringify(s.save.stars)}, lastRound ${s.save.lastRound}`);

  await key('KeyR', 'r', 82);
  await sleep(150);
  s = await state();
  check('R restarts the round', s.round === 2 && s.status === 'playing' && s.time < 2, `time ${s.time.toFixed(2)}`);

  await key('Escape', 'Escape', 27);
  s = await state();
  check('Escape pauses', s.paused === true, `paused ${s.paused}`);
  if (process.env.CAPTURE_PAUSE) {
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(process.cwd(), '.tmp', 'pause.png'), Buffer.from(shot.data, 'base64'));
  }
  await click(611, 404);
  s = await waitFor(async () => { const v = await state(); return v.mode === 'title' ? v : null; }, 2000, 'pause title button');
  check('pause overlay title button returns to title', s.mode === 'title', `mode ${s.mode}`);

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length > 0) process.exitCode = 1;
} catch (err) {
  console.error(`live-check error: ${err.message}`);
  process.exitCode = 1;
} finally {
  if (cdp) cdp.close();
  chrome.kill();
  await sleep(250);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
