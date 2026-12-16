// Keyboard and mouse input mapped into logical 1024x640 canvas coordinates.
import { VIEW } from './config.js';
import { clamp } from './math.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.screenMouse = { x: 300 + VIEW.playX, y: 256 + VIEW.playY };
    this.mouseActive = false;
    this.edges = {
      interact: false, use: false, buy: false, restart: false,
      pause: false, mute: false, confirm: false, title: false, tools: [], click: null,
    };
    this.bind();
  }

  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((clientY - rect.top) / rect.height) * VIEW.height;
    return { x: clamp(x, 0, VIEW.width), y: clamp(y, 0, VIEW.height) };
  }

  bind() {
    window.addEventListener('keydown', (event) => {
      const code = event.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) event.preventDefault();
      if (event.repeat) return;
      this.keys.add(code);
      if (code === 'KeyE') this.edges.interact = true;
      if (code === 'Space') this.edges.use = true;
      if (code === 'KeyB') this.edges.buy = true;
      if (code === 'KeyR') this.edges.restart = true;
      if (code === 'KeyP' || code === 'Escape') this.edges.pause = true;
      if (code === 'KeyM') this.edges.mute = true;
      if (code === 'Enter' || code === 'NumpadEnter') this.edges.confirm = true;
      if (code === 'KeyT') this.edges.title = true;
      if (/^Digit[1-6]$/.test(code)) this.edges.tools.push(Number(code.slice(5)) - 1);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => this.keys.clear());
    this.canvas.addEventListener('mousemove', (event) => {
      this.screenMouse = this.toLogical(event.clientX, event.clientY);
      this.mouseActive = true;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      const point = this.toLogical(event.clientX, event.clientY);
      this.screenMouse = point;
      this.mouseActive = true;
      if (event.button === 0) this.edges.click = { x: point.x, y: point.y };
      event.preventDefault();
    });
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  down(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  snapshot() {
    const screen = this.screenMouse;
    const mouse = {
      x: clamp(screen.x - VIEW.playX, 0, VIEW.playW),
      y: clamp(screen.y - VIEW.playY, 0, VIEW.playH),
    };
    const snapshot = {
      left: this.down('KeyA', 'ArrowLeft'),
      right: this.down('KeyD', 'ArrowRight'),
      up: this.down('KeyW', 'ArrowUp'),
      down: this.down('KeyS', 'ArrowDown'),
      sneak: this.down('ShiftLeft', 'ShiftRight'),
      interactPressed: this.edges.interact,
      usePressed: this.edges.use,
      buyPressed: this.edges.buy,
      restartPressed: this.edges.restart,
      pausePressed: this.edges.pause,
      mutePressed: this.edges.mute,
      confirmPressed: this.edges.confirm,
      titlePressed: this.edges.title,
      toolPressed: this.edges.tools.slice(),
      click: this.edges.click,
      mouse,
      screenMouse: { x: screen.x, y: screen.y },
      mouseActive: this.mouseActive,
      aimAngle: 0,
    };
    this.edges.interact = false;
    this.edges.use = false;
    this.edges.buy = false;
    this.edges.restart = false;
    this.edges.pause = false;
    this.edges.mute = false;
    this.edges.confirm = false;
    this.edges.title = false;
    this.edges.tools = [];
    this.edges.click = null;
    return snapshot;
  }
}
