// Full-frame bright dawn backdrop and top-bar banner art.
import { VIEW, PALETTE } from '../config.js';
import { fillRoundRect, drawText } from './theme.js';

export function drawBackdrop(ctx, time = 0) {
  const { width, height } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  sky.addColorStop(0, '#ffe9b4');
  sky.addColorStop(0.45, '#ffc783');
  sky.addColorStop(1, '#ff9872');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Sun and radiating beams.
  const sunX = 870;
  const sunY = 170;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 248, 196, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 224, 130, 0.55)');
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#fff6c8';
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + time * 0.04;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - 0.08) * 320, Math.sin(angle - 0.08) * 320);
    ctx.lineTo(Math.cos(angle + 0.08) * 320, Math.sin(angle + 0.08) * 320);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#fff4bf';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
  ctx.fill();

  // Clouds.
  ctx.fillStyle = 'rgba(255, 249, 228, 0.72)';
  const clouds = [
    [120, 150, 90, 24], [190, 130, 64, 20], [300, 220, 80, 20],
    [620, 130, 100, 24], [700, 160, 70, 18], [480, 260, 86, 20],
  ];
  for (const [cx, cy, rx, ry] of clouds) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + rx * 0.5, cy + 4, rx * 0.55, ry * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sea.
  const sea = ctx.createLinearGradient(0, 420, 0, height);
  sea.addColorStop(0, '#5cc9bf');
  sea.addColorStop(0.55, '#2f9fa3');
  sea.addColorStop(1, '#1c7480');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 420, width, height - 420);
  ctx.fillStyle = 'rgba(255, 244, 190, 0.35)';
  for (let i = 0; i < 9; i += 1) {
    const y = 440 + i * 18;
    const w = 150 - i * 10 + Math.sin(time * 1.2 + i) * 14;
    ctx.beginPath();
    ctx.ellipse(sunX - 50, y, w, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 6; row += 1) {
    const y = 452 + row * 30;
    ctx.beginPath();
    for (let x = -20; x <= width + 20; x += 20) {
      const yy = y + Math.sin(x * 0.03 + time * 1.4 + row) * 4;
      if (x === -20) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Lighthouse silhouette on the right horizon.
  ctx.save();
  ctx.translate(930, 420);
  ctx.fillStyle = '#fdf0cf';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(-15, -190);
  ctx.lineTo(15, -190);
  ctx.lineTo(24, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e85d3f';
  ctx.beginPath();
  ctx.moveTo(-21, -45);
  ctx.lineTo(-18, -95);
  ctx.lineTo(18, -95);
  ctx.lineTo(21, -45);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-16, -140);
  ctx.lineTo(-14, -170);
  ctx.lineTo(14, -170);
  ctx.lineTo(16, -140);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1f6f73';
  ctx.fillRect(-20, -198, 40, 8);
  ctx.fillStyle = '#fff3a8';
  ctx.fillRect(-13, -224, 26, 26);
  ctx.strokeStyle = '#1f6f73';
  ctx.lineWidth = 3;
  ctx.strokeRect(-13, -224, 26, 26);
  ctx.fillStyle = '#e85d3f';
  ctx.beginPath();
  ctx.moveTo(-20, -226);
  ctx.lineTo(0, -252);
  ctx.lineTo(20, -226);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#fff3a8';
  ctx.beginPath();
  ctx.moveTo(-13, -220);
  ctx.lineTo(-180, -260);
  ctx.lineTo(-180, -180);
  ctx.lineTo(-13, -204);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawTopBanner(ctx, time = 0) {
  const { width, topH } = VIEW;
  const grad = ctx.createLinearGradient(0, 0, width, topH);
  grad.addColorStop(0, '#fff3cf');
  grad.addColorStop(0.55, '#ffd893');
  grad.addColorStop(1, '#ffb37d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, topH);

  // Sun rays behind the title.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, topH);
  ctx.clip();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#fff9dc';
  for (let i = 0; i < 9; i += 1) {
    const x = 60 + i * 120 + Math.sin(time * 0.3 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 44, 0);
    ctx.lineTo(x - 20, topH);
    ctx.lineTo(x - 64, topH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Teal sea strip along the bottom edge of the banner.
  ctx.fillStyle = '#2f9fa3';
  ctx.fillRect(0, topH - 7, width, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = 0; x < width; x += 36) {
    ctx.beginPath();
    ctx.ellipse(x + 18 + Math.sin(time * 1.5 + x) * 6, topH - 4, 13, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Small lighthouse mark.
  ctx.save();
  ctx.translate(26, 32);
  ctx.fillStyle = PALETTE.tealDark;
  ctx.beginPath();
  ctx.moveTo(-7, 20);
  ctx.lineTo(-4, -12);
  ctx.lineTo(4, -12);
  ctx.lineTo(7, 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.fillRect(-5, -2, 10, 6);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-5, -18, 10, 7);
  ctx.fillStyle = PALETTE.tealDark;
  ctx.beginPath();
  ctx.moveTo(-7, -18);
  ctx.lineTo(0, -25);
  ctx.lineTo(7, -18);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPanelBackdrops(ctx) {
  // Left ledger panel.
  fillRoundRect(ctx, 8, VIEW.playY + 8, VIEW.ledgerW - 16, VIEW.playH + VIEW.toolH - 8, 14, PALETTE.panel);
  // Right roster panel.
  fillRoundRect(ctx, VIEW.rosterX + 8, VIEW.rosterY + 8, VIEW.rosterW - 16, VIEW.rosterH - 16, 14, PALETTE.panel);
}
