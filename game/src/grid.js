// Occupancy grid used for movement collision and raycast line of sight.
import { clamp } from './math.js';

export class Grid {
  constructor(width, height, cellSize, rects) {
    this.width = width;
    this.height = height;
    this.cellSize = cellSize;
    this.cols = Math.ceil(width / cellSize);
    this.rows = Math.ceil(height / cellSize);
    this.cells = new Uint8Array(this.cols * this.rows);
    this.rects = rects;
    for (const rect of rects) this.markRect(rect);
  }

  markRect(rect) {
    const c0 = clamp(Math.floor(rect.x / this.cellSize), 0, this.cols - 1);
    const c1 = clamp(Math.floor((rect.x + rect.w - 0.001) / this.cellSize), 0, this.cols - 1);
    const r0 = clamp(Math.floor(rect.y / this.cellSize), 0, this.rows - 1);
    const r1 = clamp(Math.floor((rect.y + rect.h - 0.001) / this.cellSize), 0, this.rows - 1);
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) this.cells[r * this.cols + c] = 1;
    }
  }

  cellBlocked(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return true;
    return this.cells[cy * this.cols + cx] === 1;
  }

  pointBlocked(x, y) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return true;
    return this.cellBlocked(Math.floor(x / this.cellSize), Math.floor(y / this.cellSize));
  }

  circleBlocked(x, y, radius) {
    if (x - radius < 0 || y - radius < 0 || x + radius > this.width || y + radius > this.height) return true;
    for (const rect of this.rects) {
      const nx = clamp(x, rect.x, rect.x + rect.w);
      const ny = clamp(y, rect.y, rect.y + rect.h);
      const dx = x - nx;
      const dy = y - ny;
      if (dx * dx + dy * dy < radius * radius) return true;
    }
    return false;
  }

  // DDA raycast. Returns the distance to the first blocked cell, capped at maxDist.
  raycast(ox, oy, angle, maxDist) {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const size = this.cellSize;
    let cellX = clamp(Math.floor(ox / size), 0, this.cols - 1);
    let cellY = clamp(Math.floor(oy / size), 0, this.rows - 1);
    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const tDeltaX = Math.abs(dx) < 1e-9 ? Infinity : size / Math.abs(dx);
    const tDeltaY = Math.abs(dy) < 1e-9 ? Infinity : size / Math.abs(dy);
    let tMaxX = Math.abs(dx) < 1e-9 ? Infinity : ((dx > 0 ? (cellX + 1) * size - ox : ox - cellX * size) / Math.abs(dx));
    let tMaxY = Math.abs(dy) < 1e-9 ? Infinity : ((dy > 0 ? (cellY + 1) * size - oy : oy - cellY * size) / Math.abs(dy));
    let distance = 0;
    let guard = 0;
    while (distance <= maxDist && guard < 256) {
      guard += 1;
      if (this.cellBlocked(cellX, cellY)) return Math.min(distance, maxDist);
      if (tMaxX < tMaxY) {
        distance = tMaxX;
        tMaxX += tDeltaX;
        cellX += stepX;
      } else {
        distance = tMaxY;
        tMaxY += tDeltaY;
        cellY += stepY;
      }
      if (cellX < 0 || cellY < 0 || cellX >= this.cols || cellY >= this.rows) {
        return Math.min(distance, maxDist);
      }
    }
    return maxDist;
  }

  // Grid-traversal line of sight between two points.
  lineClear(x1, y1, x2, y2) {
    const distance = Math.hypot(x2 - x1, y2 - y1);
    if (distance < 0.001) return !this.pointBlocked(x1, y1);
    const steps = Math.ceil(distance / (this.cellSize * 0.45));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      if (this.pointBlocked(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false;
    }
    return true;
  }

  // Slide a circle by (dx, dy), resolving each axis separately against rectangles.
  moveCircle(x, y, dx, dy, radius) {
    let nx = x;
    let ny = y;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (radius * 0.6)));
    const sx = dx / steps;
    const sy = dy / steps;
    for (let i = 0; i < steps; i += 1) {
      if (sx !== 0 && !this.circleBlocked(nx + sx, ny, radius)) nx += sx;
      if (sy !== 0 && !this.circleBlocked(nx, ny + sy, radius)) ny += sy;
    }
    return { x: nx, y: ny };
  }
}
