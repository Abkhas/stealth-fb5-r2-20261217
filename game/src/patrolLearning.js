// Keeps persistent incident memory. Repeated trouble spots become learned patrol stops.
import { dist } from './math.js';
import { pointSegmentDistance } from './geometry.js';

const CELL = 40;
const LEARN_THRESHOLD = 2;

export class PatrolLearning {
  constructor(initial = null) {
    this.cells = new Map();
    this.stops = [];
    if (initial) this.load(initial);
  }

  keyFor(x, y) {
    return `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  }

  record(x, y, kind = 'incident') {
    const key = this.keyFor(x, y);
    const cell = this.cells.get(key) || { x, y, count: 0, kind };
    cell.count += 1;
    cell.kind = kind;
    cell.x = x;
    cell.y = y;
    this.cells.set(key, cell);
    if (cell.count >= LEARN_THRESHOLD) {
      const existing = this.stops.find((stop) => dist(stop.x, stop.y, x, y) < 28);
      if (existing) {
        existing.count = cell.count;
        existing.kind = kind;
        return existing;
      }
      const stop = { x, y, count: cell.count, kind };
      this.stops.push(stop);
      if (this.stops.length > 12) this.stops.shift();
      return stop;
    }
    return null;
  }

  stopsForRoute(route) {
    const found = [];
    for (const stop of this.stops) {
      let near = false;
      for (let i = 0; i < route.length - 1 && !near; i += 1) {
        const a = route[i];
        const b = route[i + 1];
        if (pointSegmentDistance(stop.x, stop.y, a.x, a.y, b.x, b.y) < 62) near = true;
      }
      if (near) found.push(stop);
    }
    return found;
  }

  totalIncidents() {
    let total = 0;
    for (const cell of this.cells.values()) total += cell.count;
    return total;
  }

  serialize() {
    return {
      cells: Array.from(this.cells.values()).map((cell) => ({ ...cell })),
      stops: this.stops.map((stop) => ({ ...stop })),
    };
  }

  load(data) {
    this.cells.clear();
    this.stops = [];
    if (!data) return;
    for (const cell of data.cells || []) {
      this.cells.set(this.keyFor(cell.x, cell.y), { ...cell });
    }
    for (const stop of data.stops || []) this.stops.push({ ...stop });
  }
}
