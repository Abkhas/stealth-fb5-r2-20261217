// The 600x512 archive playfield: floor, surfaces, lamps, loot, cones, keepers and effects.
import { VIEW, PALETTE, SURFACES } from '../config.js';
import { clamp, easeOutCubic } from '../math.js';
import { buildConePolygon } from '../vision.js';
import { isLampOn } from '../light.js';
import { carriedCharts, bankedCharts, canCastOff, formatMoney } from '../loot.js';
import { guardStateLabel } from '../guardAI.js';
import { suspicionColor } from '../suspicion.js';
import { shadowAt, TIDE_SHADOW } from '../tideShadow.js';
import {
  fillRoundRect, strokeRoundRect, drawText, drawChartIcon, drawStar, roundRectPath, formatClock,
} from './theme.js';

function drawFloor(ctx) {
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, 0, 600, 512);
  for (let gy = 0; gy < 512; gy += 40) {
    for (let gx = 0; gx < 600; gx += 40) {
      const alt = ((gx / 40) + (gy / 40)) % 2 === 0;
      ctx.fillStyle = alt ? '#f3ddb6' : '#ecd1a2';
      ctx.fillRect(gx, gy, 40, 40);
    }
  }
  ctx.strokeStyle = 'rgba(150, 108, 62, 0.22)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 600; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(600, y + 0.5);
    ctx.stroke();
  }
  // Decorative compass rose chalk mark in the lower middle.
  ctx.save();
  ctx.translate(300, 448);
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = '#1f6f73';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, 34);
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.restore();
}

function drawSurfaces(ctx, world) {
  const time = world.time;
  for (const s of world.level.surfaces) {
    ctx.save();
    if (s.type === 'wood') {
      ctx.fillStyle = SURFACES.wood.fill;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = SURFACES.wood.line;
      ctx.lineWidth = 1;
      for (let y = s.y + 7; y < s.y + s.h; y += 8) {
        ctx.beginPath();
        ctx.moveTo(s.x, y + 0.5);
        ctx.lineTo(s.x + s.w, y + 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = '#7d3e28';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    } else if (s.type === 'rug') {
      ctx.fillStyle = SURFACES.rug.fill;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = '#f2c15c';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x + 4, s.y + 4, s.w - 8, s.h - 8);
      ctx.strokeStyle = 'rgba(255, 236, 190, 0.55)';
      ctx.lineWidth = 1.5;
      for (let x = s.x + 14; x < s.x + s.w - 8; x += 18) {
        ctx.beginPath();
        ctx.moveTo(x, s.y + s.h / 2 - 6);
        ctx.lineTo(x + 6, s.y + s.h / 2);
        ctx.lineTo(x, s.y + s.h / 2 + 6);
        ctx.lineTo(x - 6, s.y + s.h / 2);
        ctx.closePath();
        ctx.stroke();
      }
    } else if (s.type === 'grate') {
      ctx.fillStyle = SURFACES.grate.fill;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.fillStyle = 'rgba(92, 62, 18, 0.55)';
      for (let x = s.x + 3; x < s.x + s.w - 2; x += 6) {
        ctx.fillRect(x, s.y + 2, 2.5, s.h - 4);
      }
      ctx.fillStyle = 'rgba(255, 244, 190, 0.35)';
      ctx.fillRect(s.x + 1, s.y + 1, s.w - 2, 2);
      ctx.strokeStyle = SURFACES.grate.line;
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    } else if (s.type === 'water') {
      const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + s.h);
      grad.addColorStop(0, '#63cfc9');
      grad.addColorStop(1, '#23838c');
      ctx.fillStyle = grad;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 2;
      for (let row = 0; row < 4; row += 1) {
        const y = s.y + 12 + row * 13;
        ctx.beginPath();
        for (let x = s.x + 4; x <= s.x + s.w - 4; x += 8) {
          const yy = y + Math.sin(x * 0.09 + time * 2.2 + row) * 2.5;
          if (x === s.x + 4) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = '#1b6a75';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    }
    ctx.restore();
  }
}

function drawLightPools(ctx, world) {
  const time = world.time;
  for (const lamp of world.level.lamps) {
    if (!isLampOn(lamp, time)) continue;
    const flicker = 0.92 + Math.sin(time * 4 + lamp.x) * 0.08;
    const grad = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y, lamp.radius * flicker);
    grad.addColorStop(0, 'rgba(255, 247, 188, 0.55)');
    grad.addColorStop(0.4, 'rgba(255, 226, 132, 0.28)');
    grad.addColorStop(1, 'rgba(255, 214, 110, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(lamp.x - lamp.radius, lamp.y - lamp.radius, lamp.radius * 2, lamp.radius * 2);
  }
}

function drawSkiff(ctx, world) {
  const { x, y } = world.level.skiff;
  const time = world.time;
  const ready = canCastOff(world.charts);
  const near = Math.hypot(world.player.x - x, world.player.y - y) <= 54;
  ctx.save();
  ctx.translate(x, y);
  if (near || ready) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    ctx.strokeStyle = ready ? `rgba(242, 177, 52, ${0.55 + pulse * 0.35})` : 'rgba(255, 246, 214, 0.8)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(0, 8, 31 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Shadow.
  ctx.fillStyle = 'rgba(70, 40, 20, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 22, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Hull.
  ctx.beginPath();
  ctx.moveTo(-34, 4);
  ctx.lineTo(32, 4);
  ctx.lineTo(22, 22);
  ctx.lineTo(-24, 22);
  ctx.closePath();
  ctx.fillStyle = PALETTE.skiff;
  ctx.fill();
  ctx.strokeStyle = PALETTE.skiffDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#fff0c4';
  ctx.fillRect(-25, 9, 48, 4);
  // Mast and sail.
  ctx.strokeStyle = '#7d3e28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-2, 4);
  ctx.lineTo(-2, -28);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2, -26);
  ctx.quadraticCurveTo(26, -14, 22, 1);
  ctx.lineTo(2, 1);
  ctx.closePath();
  ctx.fillStyle = '#fff6dd';
  ctx.fill();
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-2, -28);
  ctx.lineTo(12, -23);
  ctx.lineTo(-2, -18);
  ctx.closePath();
  ctx.fill();
  // Oar.
  ctx.strokeStyle = '#8d5a28';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-18, 2);
  ctx.lineTo(-36, -8);
  ctx.stroke();
  ctx.restore();

  // Banked chart icons near the skiff.
  const banked = bankedCharts(world.charts);
  for (let i = 0; i < banked.length; i += 1) {
    drawChartIcon(ctx, 98 + i * 13, 12, 14, PALETTE.teal);
  }
  let label = near ? world.promptText() : '';
  if (!label) {
    label = world.carriedCount > 0
      ? 'E: BANK CARRIED CHARTS'
      : ready ? 'E: CAST OFF' : `BANK ${Math.max(0, 2 - world.bankedCount)} MORE TO CAST OFF`;
  }
  const w = Math.max(118, label.length * 6.2 + 14);
  const lx = 86;
  fillRoundRect(ctx, lx, 22, w, 20, 10, ready ? '#fff3c9' : '#fffaf0');
  strokeRoundRect(ctx, lx, 22, w, 20, 10, ready ? PALETTE.goldDark : PALETTE.teal, 1.5);
  drawText(ctx, label, lx + w / 2, 36, { size: 10.5, weight: 800, align: 'center', color: PALETTE.ink });
}

function drawCharts(ctx, world) {
  const time = world.time;
  for (const chart of world.charts) {
    if (chart.state !== 'world') continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + chart.x * 0.05);
    const grad = ctx.createRadialGradient(chart.x, chart.y, 2, chart.x, chart.y, 26 + pulse * 5);
    grad.addColorStop(0, 'rgba(255, 244, 176, 0.85)');
    grad.addColorStop(1, 'rgba(255, 224, 120, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(chart.x, chart.y, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(chart.x, chart.y, 15 + pulse * 2, 0, Math.PI * 2);
    ctx.stroke();
    drawChartIcon(ctx, chart.x, chart.y - 1, 21, PALETTE.chartRibbon);
    const label = `$${chart.value} · ${chart.weight}kg`;
    const w = 62;
    fillRoundRect(ctx, chart.x - w / 2, chart.y + 17, w, 17, 8, 'rgba(255, 250, 240, 0.94)');
    strokeRoundRect(ctx, chart.x - w / 2, chart.y + 17, w, 17, 8, PALETTE.coral, 1.2);
    drawText(ctx, label, chart.x, chart.y + 29.5, { size: 10.5, weight: 800, align: 'center', color: PALETTE.ink });
  }
}

function drawObstacles(ctx, world) {
  // Lightwell water interior.
  const lw = { x: 224, y: 264, w: 152, h: 116 };
  const water = ctx.createLinearGradient(lw.x, lw.y, lw.x, lw.y + lw.h);
  water.addColorStop(0, '#6ed4cc');
  water.addColorStop(0.5, '#2f9fa3');
  water.addColorStop(1, '#1c7480');
  ctx.fillStyle = water;
  ctx.fillRect(lw.x, lw.y, lw.w, lw.h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row += 1) {
    const y = lw.y + 16 + row * 20;
    ctx.beginPath();
    for (let x = lw.x + 6; x <= lw.x + lw.w - 6; x += 10) {
      const yy = y + Math.sin(x * 0.07 + world.time * 1.8 + row) * 3;
      if (x === lw.x + 6) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  drawText(ctx, 'LIGHTWELL', lw.x + lw.w / 2, lw.y + lw.h / 2 + 4, {
    size: 13, weight: 800, align: 'center', color: 'rgba(255, 250, 230, 0.85)', letterSpacing: 2,
  });

  for (const rect of world.level.obstacles) {
    ctx.save();
    // Drop shadow.
    fillRoundRect(ctx, rect.x + 4, rect.y + 5, rect.w, rect.h, 4, 'rgba(84, 48, 24, 0.20)');
    if (rect.label === 'CRATE') {
      fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 3, '#d79a5c');
      strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 3, '#8d5a28', 2);
      ctx.strokeStyle = '#8d5a28';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rect.x + 3, rect.y + 3);
      ctx.lineTo(rect.x + rect.w - 3, rect.y + rect.h - 3);
      ctx.moveTo(rect.x + rect.w - 3, rect.y + 3);
      ctx.lineTo(rect.x + 3, rect.y + rect.h - 3);
      ctx.stroke();
    } else if (rect.kind === 'shelf') {
      fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 3, PALETTE.shelf);
      fillRoundRect(ctx, rect.x, rect.y, rect.w, 7, 3, PALETTE.shelfTop);
      ctx.fillStyle = PALETTE.shelfDark;
      ctx.fillRect(rect.x, rect.y + rect.h - 5, rect.w, 5);
      const colors = [PALETTE.bookTeal, PALETTE.bookGold, PALETTE.bookCream, PALETTE.bookPlum, '#3b82c4'];
      let index = 0;
      for (let bx = rect.x + 4; bx < rect.x + rect.w - 4; bx += 7) {
        const h = 10 + ((index * 7 + Math.floor(rect.y)) % 9);
        ctx.fillStyle = colors[index % colors.length];
        ctx.fillRect(bx, rect.y + rect.h - 7 - h, 5, h);
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(bx, rect.y + rect.h - 7 - h, 1.5, h);
        index += 1;
      }
      strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 3, PALETTE.shelfDark, 2);
    } else if (rect.kind === 'rail') {
      const isWell = rect.label === 'LIGHTWELL';
      fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 3, isWell ? '#23838c' : '#1f6f73');
      fillRoundRect(ctx, rect.x, rect.y, rect.w, 5, 3, isWell ? '#7fd6c2' : '#5cc4bd');
      ctx.fillStyle = 'rgba(255, 246, 214, 0.75)';
      if (rect.w >= rect.h) {
        for (let px = rect.x + 6; px < rect.x + rect.w - 3; px += 14) ctx.fillRect(px, rect.y + 7, 3, rect.h - 10);
      } else {
        for (let py = rect.y + 6; py < rect.y + rect.h - 3; py += 14) ctx.fillRect(rect.x + 7, py, rect.w - 10, 3);
      }
      strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 3, '#124f55', 2);
    } else {
      fillRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 4, '#c98b58');
      fillRoundRect(ctx, rect.x, rect.y, rect.w, 5, 4, '#e8b27c');
      strokeRoundRect(ctx, rect.x, rect.y, rect.w, rect.h, 4, '#7d3e28', 2);
      ctx.fillStyle = '#f7e5bd';
      ctx.fillRect(rect.x + 5, rect.y + 8, rect.w - 10, 3);
    }
    ctx.restore();
  }

  // Lamp fixtures.
  for (const lamp of world.level.lamps) {
    const on = isLampOn(lamp, world.time);
    ctx.save();
    ctx.translate(lamp.x, lamp.y);
    ctx.fillStyle = 'rgba(70, 40, 20, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d3e28';
    ctx.fillRect(-2.5, 0, 5, 10);
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fillStyle = on ? '#ffe27a' : '#8d8a7a';
    ctx.fill();
    ctx.strokeStyle = on ? '#b67a12' : '#5f5d52';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (on) {
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.arc(-1.5, -4, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#5f5d52';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-4, -6);
      ctx.lineTo(4, 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawTideShadow(ctx, world) {
  const time = world.time;
  const path = TIDE_SHADOW.playW + TIDE_SHADOW.width;
  const half = TIDE_SHADOW.width / 2;
  const slant = TIDE_SHADOW.slant;
  const H = TIDE_SHADOW.playH;
  const wrapped = ((time % TIDE_SHADOW.period) + TIDE_SHADOW.period) % TIDE_SHADOW.period;
  const base = (wrapped / TIDE_SHADOW.period) * path - half;
  ctx.save();
  for (const offset of [-path, 0, path]) {
    const cx = base + offset;
    if (cx + half + Math.abs(slant) * H / 2 < -8 || cx - half - Math.abs(slant) * H / 2 > 608) continue;
    const topL = cx - half - slant * (0 - H / 2);
    const topR = cx + half - slant * (0 - H / 2);
    const botL = cx - half - slant * (H - H / 2);
    const botR = cx + half - slant * (H - H / 2);
    ctx.beginPath();
    ctx.moveTo(topL, 0);
    ctx.lineTo(topR, 0);
    ctx.lineTo(botR, H);
    ctx.lineTo(botL, H);
    ctx.closePath();
    const grad = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
    grad.addColorStop(0, 'rgba(12, 74, 94, 0.18)');
    grad.addColorStop(0.2, 'rgba(12, 74, 94, 0.42)');
    grad.addColorStop(0.8, 'rgba(12, 74, 94, 0.42)');
    grad.addColorStop(1, 'rgba(12, 74, 94, 0.18)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(143, 224, 196, 0.24)';
    ctx.lineWidth = 2;
    for (let k = -H; k < TIDE_SHADOW.width + H; k += 18) {
      ctx.beginPath();
      ctx.moveTo(cx - half + k, 0);
      ctx.lineTo(cx - half + k - slant * H, H);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(143, 224, 196, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(topL, 0);
    ctx.lineTo(botL, H);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(topR, 0);
    ctx.lineTo(botR, H);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNoiseRings(ctx, world) {
  for (const ring of world.noiseRings) {
    const p = clamp(ring.t / ring.life, 0, 1);
    const radius = Math.max(8, ring.radius * (0.22 + 0.78 * easeOutCubic(p)));
    const alpha = (1 - p) * 0.85;
    ctx.save();
    ctx.lineWidth = ring.kind === 'step' ? 2 : 3.5;
    if (ring.masked) {
      ctx.strokeStyle = `rgba(31, 138, 138, ${alpha * 0.75})`;
      ctx.setLineDash([7, 6]);
    } else if (ring.kind === 'step') {
      ctx.strokeStyle = `rgba(255, 250, 235, ${alpha})`;
    } else {
      ctx.strokeStyle = `rgba(232, 93, 63, ${alpha})`;
    }
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (ring.kind !== 'step' && p < 0.8) {
      const label = ring.masked ? `MASKED ${ring.label}` : ring.label;
      const w = label.length * 6 + 12;
      const ly = Math.max(12, ring.y - radius - 6);
      fillRoundRect(ctx, ring.x - w / 2, ly - 11, w, 16, 8, ring.masked ? 'rgba(225, 247, 240, 0.92)' : 'rgba(255, 244, 226, 0.94)');
      drawText(ctx, label, ring.x, ly + 1, { size: 9.5, weight: 800, align: 'center', color: ring.masked ? PALETTE.tealDark : PALETTE.coralDark });
    }
    ctx.restore();
  }
}

function coneColors(guard) {
  if (guard.state === 'alerted') {
    return { inner: 'rgba(255, 78, 58, 0.64)', outer: 'rgba(255, 78, 58, 0.20)', stroke: 'rgba(214, 48, 36, 0.96)' };
  }
  if (guard.state === 'suspicious') {
    return { inner: 'rgba(255, 132, 42, 0.62)', outer: 'rgba(255, 132, 42, 0.18)', stroke: 'rgba(214, 86, 20, 0.94)' };
  }
  if (guard.state === 'investigate') {
    return { inner: 'rgba(255, 178, 52, 0.62)', outer: 'rgba(255, 178, 52, 0.18)', stroke: 'rgba(204, 124, 18, 0.92)' };
  }
  return { inner: 'rgba(255, 210, 58, 0.66)', outer: 'rgba(255, 210, 58, 0.18)', stroke: 'rgba(190, 116, 10, 0.96)' };
}

function drawCones(ctx, world) {
  for (const guard of world.guards) {
    const guardShadow = shadowAt(guard.x, guard.y, world.time);
    const cone = buildConePolygon(guard, world.level, world.alarm.level, 30, guardShadow.strength);
    const colors = coneColors(guard);
    const grad = ctx.createRadialGradient(guard.x, guard.y, 8, guard.x, guard.y, cone.len);
    grad.addColorStop(0, colors.inner);
    grad.addColorStop(0.62, colors.inner.replace(/0\.\d+\)$/, '0.38)'));
    grad.addColorStop(1, colors.outer);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cone.points[0].x, cone.points[0].y);
    for (let i = 1; i < cone.points.length; i += 1) ctx.lineTo(cone.points[i].x, cone.points[i].y);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = colors.stroke;
    ctx.lineWidth = guard.state === 'alerted' ? 3.5 + Math.sin(world.time * 10) * 1 : 2.5;
    ctx.stroke();
    // Bright rim wedges at the cone mouth.
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.arc(guard.x, guard.y, Math.min(cone.len, 50), cone.start, cone.end);
    ctx.strokeStyle = '#fff6c8';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }
}

function drawRoutes(ctx, world) {
  if (world.tools.active.tideglass <= 0) return;
  for (const guard of world.guards) {
    const route = guard.patrol.route;
    ctx.save();
    ctx.strokeStyle = guard.props.color;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(route[0].x, route[0].y);
    for (let i = 1; i < route.length; i += 1) ctx.lineTo(route[i].x, route[i].y);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const wp of route) {
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = guard.props.color;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const stops = world.learning.stopsForRoute(route);
    for (const stop of stops) {
      ctx.save();
      ctx.translate(stop.x, stop.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeStyle = PALETTE.goldDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(-6, -6, 12, 12);
      ctx.restore();
      drawText(ctx, `LEARNED ×${stop.count}`, stop.x, stop.y - 10, {
        size: 9.5, weight: 800, align: 'center', color: PALETTE.goldDark, outline: PALETTE.cream,
      });
    }
    ctx.restore();
  }
}

function drawGuards(ctx, world) {
  for (const guard of world.guards) {
    const props = guard.props;
    ctx.save();
    // Shadow.
    ctx.fillStyle = 'rgba(70, 40, 20, 0.26)';
    ctx.beginPath();
    ctx.ellipse(guard.x, guard.y + 12, 17, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lantern glow.
    const lx = guard.x + Math.cos(guard.facing) * 17;
    const ly = guard.y + Math.sin(guard.facing) * 17;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 34);
    glow.addColorStop(0, 'rgba(255, 244, 170, 0.9)');
    glow.addColorStop(1, 'rgba(255, 224, 120, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 34, 0, Math.PI * 2);
    ctx.fill();

    // Body.
    ctx.beginPath();
    ctx.arc(guard.x, guard.y, 15, 0, Math.PI * 2);
    ctx.fillStyle = props.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = props.dark;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(guard.x - 4, guard.y - 5, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
    ctx.fill();

    // Keeper cap.
    ctx.fillStyle = props.dark;
    ctx.beginPath();
    ctx.ellipse(guard.x, guard.y - 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(guard.x - 7, guard.y - 20, 14, 8);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(guard.x - 7, guard.y - 15, 14, 2.5);

    // Lantern.
    ctx.beginPath();
    ctx.arc(lx, ly, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1a6';
    ctx.fill();
    ctx.strokeStyle = '#9a6a12';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Suspicion bar and state pill.
    const showBar = guard.suspicion >= 4 || guard.state !== 'patrol';
    if (showBar) {
      const barW = 42;
      const bx = guard.x - barW / 2;
      const by = guard.y - 40;
      fillRoundRect(ctx, bx - 2, by - 2, barW + 4, 10, 4, 'rgba(255, 250, 238, 0.94)');
      fillRoundRect(ctx, bx, by, barW * clamp(guard.suspicion / 100, 0, 1), 6, 3, suspicionColor(guard.suspicion));
      strokeRoundRect(ctx, bx - 2, by - 2, barW + 4, 10, 4, PALETTE.ink, 1.2);
      const label = `${guardStateLabel(guard)} ${Math.round(guard.suspicion)}%`;
      const lw = label.length * 5.8 + 12;
      fillRoundRect(ctx, guard.x - lw / 2, by - 20, lw, 16, 8, guard.state === 'alerted' ? PALETTE.alarm : 'rgba(255, 250, 238, 0.95)');
      strokeRoundRect(ctx, guard.x - lw / 2, by - 20, lw, 16, 8, suspicionColor(guard.suspicion), 1.2);
      drawText(ctx, label, guard.x, by - 8.5, {
        size: 9.5, weight: 800, align: 'center', color: guard.state === 'alerted' ? '#fff' : PALETTE.ink,
      });
    }
    if (guard.alertPing > 0) {
      const p = 1 - guard.alertPing / 1.5;
      ctx.strokeStyle = `rgba(232, 93, 63, ${(1 - p) * 0.8})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(guard.x, guard.y, 20 + p * 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPlayer(ctx, world, ui) {
  const p = world.player;
  ctx.save();
  // Trail.
  for (let i = 0; i < p.trail.length; i += 1) {
    const t = p.trail[i];
    const age = world.time - t.t;
    if (age > 0.5) continue;
    ctx.fillStyle = `rgba(35, 48, 95, ${0.18 * (1 - age / 0.5)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(70, 40, 20, 0.26)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 9, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Grace ring.
  if (p.graceTimer > 0) {
    ctx.strokeStyle = `rgba(143, 224, 196, ${0.55 + 0.35 * Math.sin(world.time * 12)})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Carried chart stack behind the player.
  const carried = carriedCharts(world.charts);
  for (let i = 0; i < carried.length; i += 1) {
    const ox = -Math.cos(p.aim) * (13 + i * 5) + Math.cos(p.aim + Math.PI / 2) * (i * 3 - 3);
    const oy = -Math.sin(p.aim) * (13 + i * 5) + Math.sin(p.aim + Math.PI / 2) * (i * 3 - 3);
    drawChartIcon(ctx, p.x + ox, p.y + oy, 13, PALETTE.coral);
  }

  // Scarf tail.
  ctx.strokeStyle = PALETTE.playerScarf;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x - Math.cos(p.aim) * 7, p.y - Math.sin(p.aim) * 7);
  ctx.lineTo(p.x - Math.cos(p.aim) * 17 + Math.sin(world.time * 8) * 2, p.y - Math.sin(p.aim) * 17);
  ctx.stroke();

  // Cream halo so the runner reads clearly against keepers and cones.
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 250, 238, 0.92)';
  ctx.fill();

  // Body.
  ctx.beginPath();
  ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
  ctx.fillStyle = p.hurtFlash > 0 ? PALETTE.coral : PALETTE.player;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = PALETTE.playerOutline;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x - 3, p.y - 3.5, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
  ctx.fill();

  // Aim line and reticle.
  if (ui && ui.mouseActive && world.status === 'playing') {
    ctx.strokeStyle = 'rgba(232, 93, 63, 0.72)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.aim) * 13, p.y + Math.sin(p.aim) * 13);
    ctx.lineTo(p.x + Math.cos(p.aim) * 34, p.y + Math.sin(p.aim) * 34);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = clamp(world.mouse.x, 0, 600);
    const my = clamp(world.mouse.y, 0, 512);
    ctx.strokeStyle = PALETTE.coral;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx, my, 7, 0, Math.PI * 2);
    ctx.moveTo(mx - 11, my);
    ctx.lineTo(mx - 4, my);
    ctx.moveTo(mx + 4, my);
    ctx.lineTo(mx + 11, my);
    ctx.moveTo(mx, my - 11);
    ctx.lineTo(mx, my - 4);
    ctx.moveTo(mx, my + 4);
    ctx.lineTo(mx, my + 11);
    ctx.stroke();
  }

  // Sneak pill.
  if (p.sneaking) {
    fillRoundRect(ctx, p.x - 22, p.y - 32, 44, 15, 7, 'rgba(255, 250, 238, 0.94)');
    strokeRoundRect(ctx, p.x - 22, p.y - 32, 44, 15, 7, PALETTE.teal, 1.2);
    drawText(ctx, 'SNEAK', p.x, p.y - 21, { size: 9.5, weight: 800, align: 'center', color: PALETTE.tealDark });
  }
  ctx.restore();
}

function drawEffects(ctx, world) {
  // Throwables.
  for (const proj of world.tools.throws) {
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 93, 63, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    proj.trail.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.stroke();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.spin);
    ctx.fillStyle = proj.toolId === 'whistle' ? '#f2b134' : '#e85d3f';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6dd';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.stroke();
    ctx.restore();
  }
  // Clatter pops.
  for (const pop of world.clatterPops) {
    const p = clamp(pop.t / pop.life, 0, 1);
    ctx.save();
    ctx.translate(pop.x, pop.y);
    ctx.strokeStyle = `rgba(232, 93, 63, ${1 - p})`;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      const r1 = 6 + p * 16;
      const r2 = r1 + 7;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
      ctx.lineTo(Math.cos(angle) * r2, Math.sin(angle) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Lamp snuff puffs.
  for (const puff of world.lampPuffs) {
    const p = clamp(puff.t / puff.life, 0, 1);
    ctx.save();
    ctx.globalAlpha = (1 - p) * 0.55;
    ctx.fillStyle = '#e9f3ea';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(puff.x + Math.sin(i * 2.1) * 8 * p, puff.y - p * (18 + i * 7), 5 + p * 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Foghorn pulse.
  if (world.foghornPulse > 0) {
    const p = 1 - world.foghornPulse;
    ctx.save();
    ctx.strokeStyle = `rgba(31, 138, 138, ${world.foghornPulse * 0.6})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(world.player.x, world.player.y, 18 + p * 230, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawActivePills(ctx, world) {
  const pills = [];
  if (world.tools.active.foghorn > 0) pills.push({ text: `FOG BELL MASKING ${world.tools.active.foghorn.toFixed(1)}s`, color: PALETTE.teal, fill: '#e1f7f0' });
  if (world.tools.active.softsoles > 0) pills.push({ text: `SOFT SOLES ${world.tools.active.softsoles.toFixed(1)}s`, color: PALETTE.tealDark, fill: '#f0fbf5' });
  if (world.tools.active.tideglass > 0) pills.push({ text: `TIDE GLASS ${world.tools.active.tideglass.toFixed(1)}s`, color: PALETTE.goldDark, fill: '#fff3c9' });
  let y = 38;
  for (const pill of pills) {
    const w = pill.text.length * 6.6 + 18;
    fillRoundRect(ctx, 590 - w, y, w, 22, 11, pill.fill);
    strokeRoundRect(ctx, 590 - w, y, w, 22, 11, pill.color, 1.8);
    drawText(ctx, pill.text, 590 - w / 2, y + 15, { size: 11, weight: 800, align: 'center', color: pill.color });
    y += 27;
  }
}

function drawFog(ctx, world) {
  const active = world.tools.active.foghorn;
  if (active <= 0) return;
  const time = world.time;
  ctx.save();
  ctx.fillStyle = 'rgba(228, 247, 238, 0.17)';
  ctx.fillRect(0, 0, 600, 512);
  for (let i = 0; i < 6; i += 1) {
    const x = ((time * (18 + i * 4) + i * 130) % 760) - 80;
    const y = 70 + i * 72 + Math.sin(time * 1.3 + i) * 12;
    const grad = ctx.createRadialGradient(x, y, 10, x, y, 130);
    grad.addColorStop(0, 'rgba(245, 255, 250, 0.30)');
    grad.addColorStop(1, 'rgba(225, 247, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, 150, 46, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawNextMovePanel(ctx, world) {
  const b = world.breakdown();
  const x = 382;
  const y = 404;
  const w = 208;
  const h = 98;
  fillRoundRect(ctx, x, y, w, h, 10, 'rgba(255, 250, 240, 0.96)');
  strokeRoundRect(ctx, x, y, w, h, 10, PALETTE.tealDark, 2);
  ctx.save();
  roundRectPath(ctx, x + 1, y + 1, w - 2, 19, 9);
  ctx.clip();
  ctx.fillStyle = '#e9f8f1';
  ctx.fillRect(x + 1, y + 1, w - 2, 20);
  ctx.restore();
  drawText(ctx, 'NEXT MOVE', x + 9, y + 14, { size: 10, weight: 900, color: PALETTE.tealDark, letterSpacing: 0.8 });
  drawText(ctx, `ROUND ${world.round.id}`, x + w - 9, y + 14, { size: 9, weight: 800, align: 'right', color: PALETTE.inkSoft });

  const seen = b.seenPercent;
  const seenColor = seen >= 100 ? PALETTE.alarm : seen >= 50 ? PALETTE.coralDark : seen >= 28 ? PALETTE.goldDark : PALETTE.tealDark;
  drawText(ctx, `SEEN ${seen.toFixed(1)}%`, x + 9, y + 37, { size: 15, weight: 900, color: seenColor });
  drawText(ctx, seen >= 50 ? 'NEAR-MISS ZONE' : 'SAFE < 50%', x + w - 9, y + 36, {
    size: 8.5, weight: 800, align: 'right', color: seen >= 50 ? PALETTE.coralDark : PALETTE.tealDark,
  });

  const sh = b.shadow;
  const shadowText = sh.inside ? `HERE ${sh.timer.toFixed(1)}s` : `IN ${sh.timer.toFixed(1)}s`;
  drawText(ctx, 'TIDE SHADOW', x + 9, y + 54, { size: 8.5, weight: 800, color: PALETTE.tealDark, letterSpacing: 0.4 });
  drawText(ctx, shadowText, x + 86, y + 54, { size: 10, weight: 900, color: sh.inside ? PALETTE.tealDark : PALETTE.inkSoft });
  drawText(ctx, `BELL ${formatClock(b.bellRemaining)}`, x + w - 9, y + 54, {
    size: 8.5, weight: 800, align: 'right', color: b.bellRemaining <= 30 ? PALETTE.coralDark : PALETTE.inkSoft,
  });

  fillRoundRect(ctx, x + 6, y + 62, 96, 30, 6, '#e9f8f1');
  strokeRoundRect(ctx, x + 6, y + 62, 96, 30, 6, PALETTE.teal, 1.2);
  drawText(ctx, 'BANK SAFE', x + 12, y + 73, { size: 7.5, weight: 800, color: PALETTE.tealDark, letterSpacing: 0.4 });
  drawText(ctx, formatMoney(b.bankedValue), x + 12, y + 87, { size: 14, weight: 900, color: PALETTE.ink });

  fillRoundRect(ctx, x + 106, y + 62, 96, 30, 6, '#fff0e6');
  strokeRoundRect(ctx, x + 106, y + 62, 96, 30, 6, PALETTE.coral, 1.2);
  drawText(ctx, `CARRY ${formatMoney(b.carriedValue)}`, x + 112, y + 73, { size: 7.5, weight: 800, color: PALETTE.coralDark, letterSpacing: 0.2 });
  drawText(ctx, `LOSS ${formatMoney(b.exactLoss)}`, x + 112, y + 87, { size: 12.5, weight: 900, color: PALETTE.coralDark });
}

function drawNearMissBanner(ctx, world) {
  const banner = world.nearMissBanner;
  if (!banner) return;
  const remain = banner.life - banner.t;
  if (remain <= 0) return;
  const alpha = remain < 0.4 ? remain / 0.4 : 1;
  const x = 10;
  const y = 44;
  const w = 356;
  const h = 34;
  ctx.save();
  ctx.globalAlpha = alpha;
  fillRoundRect(ctx, x, y, w, h, 9, 'rgba(226, 248, 238, 0.97)');
  strokeRoundRect(ctx, x, y, w, h, 9, PALETTE.ok, 2.2);
  fillRoundRect(ctx, x + 1, y + 1, 7, h - 2, 3, PALETTE.ok);
  drawText(ctx, `NEAR-MISS RECOVERY · +$${banner.bonus}`, x + 15, y + 13, {
    size: 9.5, weight: 900, color: '#145c40', letterSpacing: 0.5,
  });
  drawText(ctx, `${banner.guardName.toUpperCase()}  ${banner.peak}% → ${banner.current}%`, x + 15, y + 27, {
    size: 12, weight: 900, color: PALETTE.ink, maxWidth: w - 24,
  });
  const frac = clamp(1 - banner.current / Math.max(1, banner.peak), 0, 1);
  fillRoundRect(ctx, x + w - 86, y + 8, 76, 6, 3, '#c9e9dc');
  fillRoundRect(ctx, x + w - 86, y + 8, 76 * frac, 6, 3, PALETTE.ok);
  ctx.restore();
}

function drawPrompt(ctx, world) {
  const prompt = world.promptText();
  if (!prompt) return;
  const w = prompt.length * 8.2 + 30;
  const x = Math.max(8, Math.min(300 - w / 2, 376 - w));
  const y = 480;
  fillRoundRect(ctx, x, y, w, 26, 13, '#fff8e6');
  strokeRoundRect(ctx, x, y, w, 26, 13, PALETTE.goldDark, 2);
  drawText(ctx, prompt, x + w / 2, y + 18, { size: 13.5, weight: 800, align: 'center', color: PALETTE.ink });
}

export function drawPlayfield(ctx, world, ui) {
  const { playX, playY, playW, playH } = VIEW;
  ctx.save();
  ctx.beginPath();
  ctx.rect(playX, playY, playW, playH);
  ctx.clip();
  const shake = world.shake;
  const sx = shake > 0 ? Math.sin(world.time * 70) * shake * 0.5 : 0;
  const sy = shake > 0 ? Math.cos(world.time * 83) * shake * 0.4 : 0;
  ctx.translate(playX + sx, playY + sy);

  drawFloor(ctx);
  drawSurfaces(ctx, world);
  drawLightPools(ctx, world);
  drawSkiff(ctx, world);
  drawCharts(ctx, world);
  drawObstacles(ctx, world);
  drawTideShadow(ctx, world);
  drawNoiseRings(ctx, world);
  drawCones(ctx, world);
  drawRoutes(ctx, world);
  drawGuards(ctx, world);
  drawPlayer(ctx, world, ui);
  drawEffects(ctx, world);
  drawFog(ctx, world);
  drawNearMissBanner(ctx, world);
  drawNextMovePanel(ctx, world);
  drawActivePills(ctx, world);
  drawPrompt(ctx, world);

  if (world.flash > 0) {
    ctx.fillStyle = world.flashTone === 'alarm'
      ? `rgba(232, 70, 50, ${world.flash * 0.26})`
      : `rgba(143, 224, 196, ${world.flash * 0.24})`;
    ctx.fillRect(0, 0, 600, 512);
  }
  ctx.restore();

  // Playfield frame.
  strokeRoundRect(ctx, playX - 3, playY - 3, playW + 6, playH + 6, 8, PALETTE.tealDark, 4);
  strokeRoundRect(ctx, playX + 1, playY + 1, playW - 2, playH - 2, 4, 'rgba(255, 250, 230, 0.65)', 2);
}
