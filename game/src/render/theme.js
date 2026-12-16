// Canvas drawing primitives, icons and panel helpers shared by all render modules.
import { FONT, FONT_DISPLAY, PALETTE } from '../config.js';

export function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fill) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function strokeRoundRect(ctx, x, y, w, h, r, stroke, lineWidth = 2) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

export function panel(ctx, x, y, w, h, options = {}) {
  const {
    fill = PALETTE.panel, stroke = PALETTE.panelEdge, radius = 12,
    shadow = true, lineWidth = 2,
  } = options;
  if (shadow) {
    ctx.save();
    ctx.shadowColor = PALETTE.panelShadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    fillRoundRect(ctx, x, y, w, h, radius, fill);
    ctx.restore();
  } else {
    fillRoundRect(ctx, x, y, w, h, radius, fill);
  }
  strokeRoundRect(ctx, x, y, w, h, radius, stroke, lineWidth);
}

export function drawText(ctx, text, x, y, options = {}) {
  const {
    size = 14, weight = 600, color = PALETTE.ink, align = 'left',
    baseline = 'alphabetic', family = FONT, maxWidth = null, letterSpacing = null,
  } = options;
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (letterSpacing !== null && 'letterSpacing' in ctx) ctx.letterSpacing = `${letterSpacing}px`;
  if (maxWidth) ctx.fillText(text, x, y, maxWidth);
  else ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawTextOutlined(ctx, text, x, y, options = {}) {
  const { outline = PALETTE.cream, outlineWidth = 4 } = options;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineWidth = outlineWidth;
  ctx.strokeStyle = outline;
  ctx.font = `${options.weight || 700} ${options.size || 14}px ${options.family || FONT}`;
  ctx.textAlign = options.align || 'left';
  ctx.textBaseline = options.baseline || 'alphabetic';
  ctx.strokeText(text, x, y);
  ctx.restore();
  drawText(ctx, text, x, y, options);
}

export function starPath(ctx, cx, cy, outer, inner = outer * 0.46, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawStar(ctx, cx, cy, outer, filled, color = PALETTE.gold, empty = '#d8c39a') {
  starPath(ctx, cx, cy, outer);
  ctx.fillStyle = filled ? color : empty;
  ctx.fill();
  ctx.lineWidth = Math.max(1, outer * 0.14);
  ctx.strokeStyle = filled ? PALETTE.goldDark : '#b49a6a';
  ctx.stroke();
  if (filled) {
    ctx.save();
    ctx.globalAlpha = 0.45;
    starPath(ctx, cx - outer * 0.08, cy - outer * 0.1, outer * 0.46);
    ctx.fillStyle = '#fff6c9';
    ctx.fill();
    ctx.restore();
  }
}

export function drawChartIcon(ctx, x, y, size = 16, color = PALETTE.chartRibbon) {
  ctx.save();
  ctx.translate(x, y);
  const w = size * 0.82;
  const h = size;
  ctx.fillStyle = PALETTE.chart;
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = Math.max(1, size * 0.09);
  roundRectPath(ctx, -w / 2, -h / 2, w, h, size * 0.16);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, -h * 0.18);
  ctx.quadraticCurveTo(0, -h * 0.34, w * 0.26, -h * 0.12);
  ctx.moveTo(-w * 0.26, h * 0.08);
  ctx.quadraticCurveTo(0, -h * 0.08, w * 0.26, h * 0.14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(w * 0.18, -h * 0.28, size * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawToolGlyph(ctx, id, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.6, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size / 2;
  if (id === 'clicker') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.6, -s * 0.6);
    ctx.lineTo(s * 0.95, -s * 0.95);
    ctx.stroke();
  } else if (id === 'whistle') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, s * 0.25);
    ctx.lineTo(s * 0.15, -s * 0.45);
    ctx.lineTo(s * 0.55, s * 0.2);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(s * 0.1, s * 0.15, s * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(s * 0.55, -s * 0.2);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.5, s * 0.95, -s * 0.15);
    ctx.stroke();
  } else if (id === 'foghorn') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.2, -s * 0.75);
    ctx.quadraticCurveTo(s * 0.25, -s * 0.75, s * 0.35, -s * 0.1);
    ctx.lineTo(s * 0.7, s * 0.2);
    ctx.lineTo(s * 0.7, s * 0.45);
    ctx.lineTo(-s * 0.55, s * 0.45);
    ctx.lineTo(-s * 0.55, s * 0.2);
    ctx.lineTo(-s * 0.2, -s * 0.1);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.45, s * 0.65, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'snuffer') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.65);
    ctx.lineTo(s * 0.55, -s * 0.65);
    ctx.moveTo(s * 0.55, s * 0.65);
    ctx.lineTo(-s * 0.55, -s * 0.65);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -s * 0.55, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'softsoles') {
    ctx.beginPath();
    ctx.ellipse(-s * 0.15, s * 0.25, s * 0.42, s * 0.26, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.28, -s * 0.28, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.02, -s * 0.48, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'tideglass') {
    ctx.beginPath();
    ctx.arc(-s * 0.12, -s * 0.12, s * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.25, s * 0.25);
    ctx.lineTo(s * 0.78, s * 0.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-s * 0.12, -s * 0.12, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function wrapLines(ctx, text, maxWidth, font) {
  ctx.save();
  ctx.font = font;
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines;
}
