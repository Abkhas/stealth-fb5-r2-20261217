// HUD: top bar, Tide Ledger, Keeper Roster, priced toolbar, toasts and overlays.
import { VIEW, PALETTE, TOOLS, TOOL_BY_ID, REQUIRED_CHARTS, SURFACES, FONT_DISPLAY } from '../config.js';
import { clamp } from '../math.js';
import { formatMoney, formatMultiplier, lossMultiplier } from '../loot.js';
import { suspicionColor, SUSPICION } from '../suspicion.js';
import { guardStateLabel } from '../guardAI.js';
import { ROUNDS } from '../data/rounds.js';
import {
  panel, fillRoundRect, strokeRoundRect, drawText, drawStar, drawChartIcon,
  drawToolGlyph, formatClock, wrapLines,
} from './theme.js';

export const TOOLBAR = TOOLS.map((tool, index) => {
  const x = VIEW.playX + index * 100;
  const y = VIEW.toolY + 2;
  return {
    id: tool.id,
    x, y, w: 96, h: 60,
    buy: { x: x + 4, y: y + 44, w: 88, h: 13 },
  };
});

export function titleLayout() {
  const rounds = ROUNDS.map((round, index) => {
    const col = index % 7;
    const row = Math.floor(index / 7);
    return { key: `round:${index}`, roundIndex: index, x: 180 + col * 96, y: 332 + row * 56, w: 88, h: 50 };
  });
  return {
    start: { key: 'start', x: 392, y: 248, w: 240, h: 44 },
    rounds,
  };
}

export function resultButtons(world) {
  const castoff = world.status === 'castoff';
  const hasNext = castoff && world.roundIndex < ROUNDS.length - 1;
  const buttons = [];
  if (hasNext) {
    buttons.push({ key: 'next', label: 'ENTER: NEXT ROUND', x: 259, y: 478, w: 196, h: 38, primary: true });
    buttons.push({ key: 'retry', label: 'R: RETRY', x: 465, y: 478, w: 124, h: 38 });
    buttons.push({ key: 'title', label: 'T: TITLE', x: 599, y: 478, w: 124, h: 38 });
  } else {
    buttons.push({ key: castoff ? 'retry' : 'retry', label: castoff ? 'R: RETRY' : 'ENTER: RETRY', x: 259, y: 478, w: 196, h: 38, primary: true });
    buttons.push({ key: 'title', label: 'T: TITLE', x: 465, y: 478, w: 124, h: 38 });
  }
  return buttons;
}

export function pauseButtons() {
  return [
    { key: 'resume', label: 'P: RESUME', x: 300, y: 386, w: 118, h: 36, primary: true },
    { key: 'retry', label: 'R: RESTART', x: 426, y: 386, w: 118, h: 36 },
    { key: 'title', label: 'T: TITLE', x: 552, y: 386, w: 118, h: 36 },
  ];
}

function drawButton(ctx, btn, hoverKey, label = null) {
  const hover = hoverKey === btn.key;
  const primary = Boolean(btn.primary);
  const fill = primary ? (hover ? '#ffd76a' : PALETTE.gold) : (hover ? '#fff3d6' : '#fffaf0');
  const stroke = primary ? PALETTE.goldDark : PALETTE.tealDark;
  fillRoundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10, fill);
  strokeRoundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10, stroke, hover ? 3 : 2);
  drawText(ctx, label || btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 4.5, {
    size: 12, weight: 800, align: 'center', color: PALETTE.ink,
  });
}

function drawTopBar(ctx, world) {
  const b = world.breakdown();
  // Title block.
  drawText(ctx, 'BLINDEYE AUCTION', 58, 31, { size: 25, weight: 900, family: FONT_DISPLAY, color: PALETTE.ink, letterSpacing: 0.6 });
  drawText(ctx, 'DAWN HEIST · LIGHTHOUSE TIDE ARCHIVE', 58, 49, { size: 9.5, weight: 800, color: PALETTE.tealDark, letterSpacing: 1.2 });

  // Round and objective.
  drawText(ctx, `ROUND ${world.round.id} / ${ROUNDS.length} · ${world.round.name.toUpperCase()}`, 322, 25, {
    size: 12.5, weight: 900, color: PALETTE.ink, maxWidth: 252,
  });
  drawText(ctx, 'STEAL 3 CHARTS · BANK 2 · CAST OFF AT SKIFF', 322, 44, {
    size: 10, weight: 700, color: PALETTE.inkSoft,
  });

  // Score chip.
  fillRoundRect(ctx, 584, 8, 170, 48, 10, 'rgba(255, 252, 244, 0.92)');
  strokeRoundRect(ctx, 584, 8, 170, 48, 10, PALETTE.teal, 1.6);
  drawText(ctx, 'SCORE', 594, 21, { size: 8.5, weight: 800, color: PALETTE.tealDark, letterSpacing: 1 });
  drawText(ctx, formatMoney(b.score), 594, 44, { size: 19, weight: 900, color: PALETTE.ink });
  drawText(ctx, `/ ${formatMoney(b.par)} PAR`, 662, 44, { size: 9.5, weight: 800, color: PALETTE.inkSoft });
  for (let i = 0; i < 3; i += 1) {
    drawStar(ctx, 716 + i * 15, 31, 8.5, i < b.stars, PALETTE.gold, '#d8c39a');
  }

  // Alarm chip.
  fillRoundRect(ctx, 760, 8, 130, 48, 10, 'rgba(255, 252, 244, 0.92)');
  strokeRoundRect(ctx, 760, 8, 130, 48, 10, b.alarmLevel > 0 ? PALETTE.coral : PALETTE.teal, 1.6);
  drawText(ctx, 'ALARM', 770, 21, { size: 8.5, weight: 800, color: b.alarmLevel > 0 ? PALETTE.coralDark : PALETTE.tealDark, letterSpacing: 1 });
  drawText(ctx, `${b.alarmLevel}/3`, 880, 21, { size: 10, weight: 900, align: 'right', color: PALETTE.ink });
  for (let i = 0; i < 3; i += 1) {
    fillRoundRect(ctx, 770 + i * 24, 28, 20, 8, 4, i < b.alarmLevel ? PALETTE.alarm : '#e3d3b6');
    strokeRoundRect(ctx, 770 + i * 24, 28, 20, 8, 4, i < b.alarmLevel ? '#9c2218' : '#bca57f', 1);
  }
  drawText(ctx, `COLLAR LOSS ${formatMultiplier(b.lossMult)}`, 770, 48, {
    size: 8.5, weight: 800, color: b.alarmLevel > 0 ? PALETTE.coralDark : PALETTE.inkSoft,
  });

  // Bell chip.
  const bellLow = b.bellRemaining <= 30;
  fillRoundRect(ctx, 896, 8, 120, 48, 10, 'rgba(255, 252, 244, 0.92)');
  strokeRoundRect(ctx, 896, 8, 120, 48, 10, bellLow ? PALETTE.coral : PALETTE.teal, 1.6);
  drawText(ctx, 'TIDE BELL', 906, 21, { size: 8.5, weight: 800, color: bellLow ? PALETTE.coralDark : PALETTE.tealDark, letterSpacing: 1 });
  drawText(ctx, formatClock(b.bellRemaining), 906, 46, {
    size: 19, weight: 900, color: bellLow ? PALETTE.coralDark : PALETTE.ink,
  });
  drawText(ctx, b.alarmLevel > 0 ? `LOCK ${Math.ceil(b.lockdown)}s` : 'ESCAPE', 1006, 44, {
    size: 8.5, weight: 800, align: 'right', color: b.alarmLevel > 0 ? PALETTE.coralDark : PALETTE.inkSoft,
  });
}

function drawLedger(ctx, world) {
  const b = world.breakdown();
  const x = 8;
  const y = 72;
  const w = VIEW.ledgerW - 16;
  const h = 560;
  panel(ctx, x, y, w, h, { radius: 12 });
  const cx = x + 12;
  const right = x + w - 12;

  drawText(ctx, 'TIDE LEDGER', cx, y + 23, { size: 15, weight: 900, family: FONT_DISPLAY, color: PALETTE.ink });
  ctx.fillStyle = PALETTE.teal;
  ctx.fillRect(cx, y + 29, w - 24, 2);

  // BANK SAFE.
  fillRoundRect(ctx, cx - 2, y + 36, w - 20, 74, 9, '#e9f8f1');
  strokeRoundRect(ctx, cx - 2, y + 36, w - 20, 74, 9, PALETTE.teal, 1.8);
  drawText(ctx, 'BANK · SAFE', cx + 6, y + 51, { size: 10, weight: 800, color: PALETTE.tealDark, letterSpacing: 0.6 });
  drawText(ctx, formatMoney(b.bankedValue), cx + 6, y + 77, { size: 24, weight: 900, color: PALETTE.ink });
  drawText(ctx, `${b.bankedCount}/3`, right - 4, y + 77, { size: 12, weight: 900, align: 'right', color: PALETTE.tealDark });
  for (let i = 0; i < 3; i += 1) {
    const ix = cx + 16 + i * 18;
    const iy = y + 96;
    if (i < b.bankedCount) {
      drawChartIcon(ctx, ix, iy, 15, PALETTE.teal);
    } else {
      ctx.save();
      ctx.setLineDash([3, 2]);
      ctx.strokeStyle = '#8fbcb4';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ix, iy, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
  drawText(ctx, 'COLLAR-PROOF', right - 4, y + 100, { size: 8, weight: 800, align: 'right', color: PALETTE.tealDark, letterSpacing: 0.5 });

  // CARRY AT RISK.
  fillRoundRect(ctx, cx - 2, y + 118, w - 20, 96, 9, '#fff0e6');
  strokeRoundRect(ctx, cx - 2, y + 118, w - 20, 96, 9, PALETTE.coral, 1.8);
  drawText(ctx, 'CARRY · AT RISK', cx + 6, y + 133, { size: 10, weight: 800, color: PALETTE.coralDark, letterSpacing: 0.6 });
  drawText(ctx, formatMoney(b.carriedValue), cx + 6, y + 157, { size: 24, weight: 900, color: PALETTE.coralDark });
  drawText(ctx, `${b.carriedWeight}kg`, right - 4, y + 157, { size: 10.5, weight: 800, align: 'right', color: PALETTE.ink });
  fillRoundRect(ctx, cx + 2, y + 164, w - 28, 22, 6, '#ffe0cf');
  strokeRoundRect(ctx, cx + 2, y + 164, w - 28, 22, 6, PALETTE.coralDark, 1.2);
  drawText(ctx, `${formatMoney(b.carriedValue)} ${formatMultiplier(b.lossMult)} = ${formatMoney(b.exactLoss)}`, cx + (w - 24) / 2, y + 179, {
    size: 11, weight: 900, align: 'center', color: PALETTE.coralDark,
  });
  drawText(ctx, `EXACT LOSS · SLOW ${Math.round(world.player.slow * 100)}%`, cx + 6, y + 203, {
    size: 8.5, weight: 800, color: PALETTE.inkSoft, letterSpacing: 0.3,
  });

  // PAR & STARS.
  fillRoundRect(ctx, cx - 2, y + 222, w - 20, 64, 9, '#fff8e6');
  strokeRoundRect(ctx, cx - 2, y + 222, w - 20, 64, 9, PALETTE.goldDark, 1.6);
  drawText(ctx, 'PAR & STARS', cx + 6, y + 237, { size: 10, weight: 800, color: PALETTE.goldDark, letterSpacing: 0.6 });
  drawText(ctx, formatMoney(b.par), cx + 6, y + 261, { size: 19, weight: 900, color: PALETTE.ink });
  for (let i = 0; i < 3; i += 1) {
    drawStar(ctx, cx + 86 + i * 20, y + 253, 9, i < b.stars, PALETTE.gold, '#d8c39a');
  }
  drawText(ctx, '50% ★1 · 80% ★2 · 100% ★3', cx + 6, y + 278, { size: 8.5, weight: 700, color: PALETTE.inkSoft });

  // ALARM.
  fillRoundRect(ctx, cx - 2, y + 294, w - 20, 62, 9, b.alarmLevel > 0 ? '#ffe9df' : '#fff8e6');
  strokeRoundRect(ctx, cx - 2, y + 294, w - 20, 62, 9, b.alarmLevel > 0 ? PALETTE.coral : PALETTE.tealDark, 1.6);
  drawText(ctx, 'ALARM', cx + 6, y + 309, { size: 10, weight: 800, color: b.alarmLevel > 0 ? PALETTE.coralDark : PALETTE.tealDark, letterSpacing: 0.6 });
  drawText(ctx, `${b.alarmLevel}/3`, right - 4, y + 309, { size: 11, weight: 900, align: 'right', color: PALETTE.ink });
  for (let i = 0; i < 3; i += 1) {
    fillRoundRect(ctx, cx + 4 + i * 42, y + 317, 36, 9, 4.5, i < b.alarmLevel ? PALETTE.alarm : '#e3d3b6');
    strokeRoundRect(ctx, cx + 4 + i * 42, y + 317, 36, 9, 4.5, i < b.alarmLevel ? '#9c2218' : '#bca57f', 1);
  }
  drawText(ctx, b.alarmLevel > 0 ? `LOCKDOWN ${Math.ceil(b.lockdown)}s · LOSS ${formatMultiplier(b.lossMult)}` : `COLLAR FINE = CARRY ${formatMultiplier(b.lossMult)}`, cx + 6, y + 349, {
    size: 8.5, weight: 800, color: b.alarmLevel > 0 ? PALETTE.coralDark : PALETTE.inkSoft,
  });

  // EXPOSURE.
  fillRoundRect(ctx, cx - 2, y + 364, w - 20, 48, 9, '#f2fbf6');
  strokeRoundRect(ctx, cx - 2, y + 364, w - 20, 48, 9, PALETTE.teal, 1.4);
  const lit = world.player.exposure > 0.45;
  drawText(ctx, 'EXPOSURE', cx + 6, y + 379, { size: 9.5, weight: 800, color: PALETTE.tealDark, letterSpacing: 0.6 });
  drawText(ctx, world.player.inTideShadow ? 'TIDE SHADOW' : lit ? 'LIT' : 'SHADOW', cx + 6, y + 401, {
    size: world.player.inTideShadow ? 12.5 : 15, weight: 900, color: lit && !world.player.inTideShadow ? PALETTE.goldDark : PALETTE.tealDark,
  });
  drawText(ctx, (SURFACES[world.player.surface] || SURFACES.stone).label, right - 4, y + 401, {
    size: 10, weight: 800, align: 'right', color: PALETTE.inkSoft,
  });

  // ARCHIVE SCALE.
  fillRoundRect(ctx, cx - 2, y + 420, w - 20, 128, 9, '#fffaf0');
  strokeRoundRect(ctx, cx - 2, y + 420, w - 20, 128, 9, '#d8bd93', 1.4);
  drawText(ctx, 'ARCHIVE SCALE', cx + 6, y + 435, { size: 9.5, weight: 800, color: PALETTE.tealDark, letterSpacing: 0.6 });
  const scaleChips = [
    { value: '14', label: 'ROUNDS', fill: '#fff1c2', stroke: PALETTE.goldDark, color: PALETTE.goldDark },
    { value: '72', label: 'KEEPERS', fill: '#e9f8f1', stroke: PALETTE.teal, color: PALETTE.tealDark },
    { value: '7', label: 'KINDS', fill: '#fff0e6', stroke: PALETTE.coral, color: PALETTE.coralDark },
    { value: '6', label: 'TOOLS', fill: '#eef2ff', stroke: '#4a5aa8', color: '#2f3b7a' },
  ];
  const chipW = (w - 26) / 2;
  scaleChips.forEach((chip, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const bx = cx - 2 + col * (chipW + 6);
    const by = y + 444 + row * 48;
    fillRoundRect(ctx, bx, by, chipW, 42, 7, chip.fill);
    strokeRoundRect(ctx, bx, by, chipW, 42, 7, chip.stroke, 1.5);
    drawText(ctx, chip.value, bx + chipW / 2, by + 21, { size: 19, weight: 900, align: 'center', color: PALETTE.ink });
    drawText(ctx, chip.label, bx + chipW / 2, by + 35, { size: 8.2, weight: 900, align: 'center', color: chip.color, letterSpacing: 0.6 });
  });
}

function drawRoster(ctx, world) {
  const x = VIEW.rosterX + 4;
  const y = 72;
  const w = VIEW.rosterW - 16;
  const h = 560;
  panel(ctx, x, y, w, h, { radius: 12 });
  const left = x + 12;
  const right = x + w - 12;

  drawText(ctx, 'KEEPER ROSTER', left, y + 23, { size: 15, weight: 900, family: FONT_DISPLAY, color: PALETTE.ink });
  drawText(ctx, `${world.guards.length} KEEPERS`, right, y + 23, { size: 9.5, weight: 800, align: 'right', color: PALETTE.tealDark });
  drawText(ctx, 'LIVE SUSPICION % · 100% ALARMS', left, y + 39, { size: 8.5, weight: 800, color: PALETTE.inkSoft, letterSpacing: 0.5 });

  const count = world.guards.length;
  const top = y + 48;
  const rowH = Math.floor(458 / count);
  const compact = rowH < 80;
  world.guards.forEach((guard, index) => {
    const ry = top + index * rowH;
    const rh = rowH - 6;
    const alerted = guard.state === 'alerted';
    const suspicious = guard.state === 'suspicious' || guard.state === 'investigate';
    const fill = alerted ? '#ffe3da' : suspicious ? '#fff0dc' : '#fffdf7';
    const border = alerted ? PALETTE.alarm : suspicious ? '#d98a2b' : '#d8c7a6';
    fillRoundRect(ctx, left, ry, right - left, rh, 9, fill);
    strokeRoundRect(ctx, left, ry, right - left, rh, 9, border, alerted ? 2.4 : 1.4);
    // Kind color strip.
    fillRoundRect(ctx, left, ry, 6, rh, 3, guard.props.color);

    const avatarY = ry + (compact ? 20 : 24);
    const avatarX = left + 22;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, 11, 0, Math.PI * 2);
    ctx.fillStyle = guard.props.color;
    ctx.fill();
    ctx.strokeStyle = guard.props.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = guard.props.dark;
    ctx.beginPath();
    ctx.ellipse(avatarX, avatarY - 8, 9, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(avatarX - 4.5, avatarY - 14, 9, 6);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(avatarX - 4.5, avatarY - 10, 9, 2);

    const nameY = ry + (compact ? 17 : 21);
    drawText(ctx, guard.name, left + 38, nameY, { size: 12, weight: 800, color: PALETTE.ink, maxWidth: 122 });
    const kindY = ry + (compact ? 30 : 36);
    drawText(ctx, `${guard.props.label.toUpperCase()} · #${index + 1}`, left + 38, kindY, {
      size: 8.5, weight: 800, color: guard.props.dark, letterSpacing: 0.4,
    });

    const pctY = ry + (compact ? 22 : 27);
    drawText(ctx, `${Math.round(guard.suspicion)}%`, right - 8, pctY, {
      size: 18, weight: 900, align: 'right', color: suspicionColor(guard.suspicion),
    });
    drawText(ctx, 'SUSPICION', right - 8, ry + (compact ? 32 : 39), {
      size: 7.5, weight: 800, align: 'right', color: PALETTE.inkSoft, letterSpacing: 0.5,
    });

    const barY = ry + (compact ? 40 : 48);
    const barH = compact ? 9 : 11;
    const barW = right - left - 24;
    fillRoundRect(ctx, left + 12, barY, barW, barH, barH / 2, '#e6d8bd');
    const fillW = Math.max(0, barW * clamp(guard.suspicion / 100, 0, 1));
    if (fillW > 1) {
      fillRoundRect(ctx, left + 12, barY, fillW, barH, barH / 2, suspicionColor(guard.suspicion));
    }
    // Near-miss threshold tick at SUSPICION.nearMiss.
    const tickX = left + 12 + barW * (SUSPICION.nearMiss / 100);
    ctx.strokeStyle = 'rgba(23, 63, 67, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tickX, barY - 1);
    ctx.lineTo(tickX, barY + barH + 1);
    ctx.stroke();
    strokeRoundRect(ctx, left + 12, barY, barW, barH, barH / 2, PALETTE.ink, 1.3);

    const stateY = ry + (compact ? 52 : 63);
    const stateLabel = guardStateLabel(guard);
    const stateColor = alerted ? PALETTE.alarm : suspicious ? '#b86412' : guard.state === 'return' ? '#6b6f8a' : PALETTE.tealDark;
    const pillW = stateLabel.length * 5.6 + 14;
    fillRoundRect(ctx, left + 12, stateY, pillW, 14, 7, alerted ? '#fff' : 'rgba(255,255,255,0.72)');
    strokeRoundRect(ctx, left + 12, stateY, pillW, 14, 7, stateColor, 1);
    drawText(ctx, stateLabel, left + 12 + pillW / 2, stateY + 10, { size: 8.5, weight: 800, align: 'center', color: stateColor });
    if (guard.suspicion >= SUSPICION.nearMiss && guard.state !== 'alerted') {
      drawText(ctx, 'NEAR-MISS ZONE', right - 8, stateY + 10, { size: 8, weight: 800, align: 'right', color: PALETTE.coralDark });
    }
  });

  const footY = y + h - 34;
  fillRoundRect(ctx, left, footY, right - left, 24, 8, '#e9f8f1');
  strokeRoundRect(ctx, left, footY, right - left, 24, 8, PALETTE.teal, 1.2);
  drawText(ctx, `NEAR MISS: ${SUSPICION.nearMiss}%→${SUSPICION.recover}% · +$25`, left + (right - left) / 2, footY + 16, {
    size: 8.5, weight: 800, align: 'center', color: PALETTE.tealDark,
  });
}

function drawToolbar(ctx, world, ui) {
  const state = world.tools;
  for (const card of TOOLBAR) {
    const tool = TOOL_BY_ID[card.id];
    const selected = state.selected === card.id;
    const hover = ui.hoverKey === `tool:${card.id}`;
    const owned = state.inventory[card.id];
    const cooldown = state.cooldowns[card.id];
    const activeTime = state.active[card.id] || 0;
    const canBuy = world.purse >= tool.price && owned < 3;
    const fill = selected ? '#fff1c2' : hover ? '#fff8e6' : '#fffaf0';
    fillRoundRect(ctx, card.x, card.y, card.w, card.h, 9, fill);
    strokeRoundRect(ctx, card.x, card.y, card.w, card.h, 9, selected ? PALETTE.goldDark : hover ? PALETTE.coral : PALETTE.tealDark, selected ? 3 : 1.6);
    if (selected) {
      fillRoundRect(ctx, card.x + 30, card.y - 3, 36, 7, 3.5, PALETTE.gold);
    }
    // Key badge.
    fillRoundRect(ctx, card.x + 6, card.y + 6, 15, 15, 4, selected ? PALETTE.gold : PALETTE.tealDark);
    drawText(ctx, tool.key, card.x + 13.5, card.y + 17, { size: 10, weight: 900, align: 'center', color: selected ? PALETTE.ink : '#fff' });
    drawText(ctx, tool.name, card.x + 25, card.y + 18, { size: 9.8, weight: 900, color: PALETTE.ink, maxWidth: 44 });
    drawText(ctx, `$${tool.price}`, card.x + card.w - 5, card.y + 18, { size: 10, weight: 900, align: 'right', color: PALETTE.goldDark });

    // Glyph and count.
    drawToolGlyph(ctx, card.id, card.x + 17, card.y + 36, 19, selected ? PALETTE.coralDark : PALETTE.tealDark);
    drawText(ctx, `×${owned}`, card.x + 32, card.y + 41, { size: 12.5, weight: 900, color: owned > 0 ? PALETTE.ink : '#9a8f7e' });
    if (activeTime > 0) {
      drawText(ctx, `${activeTime.toFixed(1)}s`, card.x + 56, card.y + 41, { size: 10, weight: 900, color: PALETTE.tealDark });
    } else if (cooldown > 0) {
      drawText(ctx, `${cooldown.toFixed(1)}s`, card.x + 56, card.y + 41, { size: 10, weight: 900, color: PALETTE.coralDark });
    } else if (owned > 0) {
      drawText(ctx, 'READY', card.x + 56, card.y + 41, { size: 8.5, weight: 800, color: PALETTE.tealDark });
    } else {
      drawText(ctx, 'EMPTY', card.x + 56, card.y + 41, { size: 8.5, weight: 800, color: '#9a8f7e' });
    }

    // Buy strip.
    const buyHover = ui.hoverKey === `buy:${card.id}`;
    const buyFill = owned >= 3 ? '#e4d8c0' : canBuy ? (buyHover ? '#ffd76a' : PALETTE.gold) : '#e4d8c0';
    fillRoundRect(ctx, card.buy.x, card.buy.y, card.buy.w, card.buy.h, 5, buyFill);
    strokeRoundRect(ctx, card.buy.x, card.buy.y, card.buy.w, card.buy.h, 5, canBuy ? PALETTE.goldDark : '#a99a80', 1);
    const buyLabel = owned >= 3 ? 'MAX 3' : `B · BUY $${tool.price}`;
    drawText(ctx, buyLabel, card.buy.x + card.buy.w / 2, card.buy.y + 10, {
      size: 8.5, weight: 900, align: 'center', color: canBuy ? PALETTE.ink : '#7c725f',
    });
  }

  if (ui.hoverToolId && world.status === 'playing') {
    const tool = TOOL_BY_ID[ui.hoverToolId];
    const card = TOOLBAR.find((item) => item.id === ui.hoverToolId);
    if (tool && card) {
      const w = 300;
      const x = clamp(card.x - 100, 192, 480);
      const y = 544;
      fillRoundRect(ctx, x, y, w, 27, 8, 'rgba(23, 63, 67, 0.94)');
      strokeRoundRect(ctx, x, y, w, 27, 8, PALETTE.gold, 1.5);
      drawText(ctx, `${tool.label}: ${tool.desc}`, x + 10, y + 18, {
        size: 9.5, weight: 700, color: '#fff8e6', maxWidth: w - 20,
      });
    }
  }
}

function drawToasts(ctx, world) {
  const visible = world.toasts.slice(-4);
  visible.forEach((toast, index) => {
    const fade = toast.life - toast.t < 0.35 ? (toast.life - toast.t) / 0.35 : 1;
    const tone = toast.tone;
    let fill = 'rgba(255, 250, 240, 0.96)';
    let stroke = PALETTE.tealDark;
    let color = PALETTE.ink;
    if (tone === 'alarm') { fill = 'rgba(255, 232, 222, 0.97)'; stroke = PALETTE.alarm; color = '#8f1d14'; }
    else if (tone === 'ok') { fill = 'rgba(226, 248, 238, 0.97)'; stroke = PALETTE.ok; color = '#145c40'; }
    else if (tone === 'warn') { fill = 'rgba(255, 243, 201, 0.97)'; stroke = PALETTE.goldDark; color = '#7a520c'; }
    else if (tone === 'tool') { fill = 'rgba(225, 247, 240, 0.97)'; stroke = PALETTE.teal; color = PALETTE.tealDark; }
    else if (tone === 'loot') { fill = 'rgba(255, 236, 210, 0.97)'; stroke = PALETTE.coral; color = PALETTE.coralDark; }
    else if (tone === 'buy') { fill = 'rgba(255, 243, 201, 0.97)'; stroke = PALETTE.goldDark; color = '#7a520c'; }
    const text = toast.text;
    const w = Math.min(360, text.length * 6.2 + 24);
    const x = VIEW.playX + VIEW.playW / 2 - w / 2;
    const y = VIEW.playY + 78 + index * 26;
    ctx.save();
    ctx.globalAlpha = fade;
    fillRoundRect(ctx, x, y, w, 22, 11, fill);
    strokeRoundRect(ctx, x, y, w, 22, 11, stroke, 1.6);
    drawText(ctx, text, VIEW.playX + VIEW.playW / 2, y + 15, { size: 10, weight: 800, align: 'center', color, maxWidth: w - 14 });
    ctx.restore();
  });
}

function drawTitleOverlay(ctx, ui, save) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 60, 64, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const px = 132;
  const py = 56;
  const pw = 760;
  const ph = 544;
  panel(ctx, px, py, pw, ph, { fill: '#fff6e3', stroke: PALETTE.coral, radius: 18, lineWidth: 3 });
  const cx = VIEW.width / 2;

  drawText(ctx, 'BLINDEYE AUCTION', cx + 3, 127, { size: 50, weight: 900, family: FONT_DISPLAY, align: 'center', color: PALETTE.coral, letterSpacing: 1 });
  drawText(ctx, 'BLINDEYE AUCTION', cx, 124, { size: 50, weight: 900, family: FONT_DISPLAY, align: 'center', color: PALETTE.ink, letterSpacing: 1 });
  drawText(ctx, 'BRIGHT DAWN HEIST AT THE LIGHTHOUSE TIDE ARCHIVE', cx, 148, {
    size: 12, weight: 800, align: 'center', color: PALETTE.tealDark, letterSpacing: 2,
  });
  drawText(ctx, 'Steal the tide charts past named keepers. Bank two at the skiff,', cx, 176, { size: 11.5, weight: 600, align: 'center', color: PALETTE.inkSoft });
  drawText(ctx, 'then cast off before the tide bell floods the archive.', cx, 193, { size: 11.5, weight: 600, align: 'center', color: PALETTE.inkSoft });

  const chips = [
    { text: '14 ROUNDS', w: 108, fill: '#fff1c2', stroke: PALETTE.goldDark, color: PALETTE.goldDark },
    { text: '72 NAMED KEEPERS', w: 154, fill: '#e9f8f1', stroke: PALETTE.teal, color: PALETTE.tealDark },
    { text: '7 KINDS', w: 86, fill: '#fff0e6', stroke: PALETTE.coral, color: PALETTE.coralDark },
    { text: '6 PRICED TOOLS', w: 136, fill: '#eef2ff', stroke: '#4a5aa8', color: '#2f3b7a' },
  ];
  let chipX = cx - (chips.reduce((sum, chip) => sum + chip.w, 0) + 16) / 2;
  for (const chip of chips) {
    fillRoundRect(ctx, chipX, 206, chip.w, 26, 13, chip.fill);
    strokeRoundRect(ctx, chipX, 206, chip.w, 26, 13, chip.stroke, 1.6);
    drawText(ctx, chip.text, chipX + chip.w / 2, 223, { size: 10, weight: 900, align: 'center', color: chip.color, letterSpacing: 0.8 });
    chipX += chip.w + 8;
  }

  const layout = titleLayout();
  const label = save && save.lastRound > 0 ? `START ROUND ${save.lastRound + 1}` : 'START ROUND 1';
  drawButton(ctx, layout.start, ui.hoverKey, label);

  drawText(ctx, 'OR PICK ANY ROUND', cx, 322, { size: 10, weight: 800, align: 'center', color: PALETTE.tealDark, letterSpacing: 1.2 });
  for (const btn of layout.rounds) {
    const round = ROUNDS[btn.roundIndex];
    const hover = ui.hoverKey === btn.key;
    const stars = save && save.stars ? save.stars[btn.roundIndex] || 0 : 0;
    fillRoundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8, hover ? '#fff1c2' : '#fffdf7');
    strokeRoundRect(ctx, btn.x, btn.y, btn.w, btn.h, 8, hover ? PALETTE.coral : PALETTE.tealDark, hover ? 2.4 : 1.4);
    drawText(ctx, String(round.id).padStart(2, '0'), btn.x + 8, btn.y + 18, { size: 13, weight: 900, color: PALETTE.ink });
    for (let i = 0; i < 3; i += 1) {
      drawStar(ctx, btn.x + 56 + i * 11, btn.y + 13, 5, i < stars, PALETTE.gold, '#d8c39a');
    }
    drawText(ctx, round.name, btn.x + 8, btn.y + 38, { size: 7.5, weight: 700, color: PALETTE.inkSoft, maxWidth: btn.w - 14 });
  }

  const tips = [
    '1. STEAL 3 TIDE CHARTS. Every chart adds weight and slows your escape.',
    '2. BANK 2 CHARTS AT THE SKIFF. Banked value is safe from a collar.',
    '3. CARRY shows value × alarm multiplier = exact loss. Stay under 50% suspicion for near-miss +$25.',
    '4. CAST OFF before the tide bell. 50% / 80% / 100% of par earn 1 / 2 / 3 stars.',
  ];
  tips.forEach((tip, index) => {
    drawText(ctx, tip, 180, 472 + index * 17, { size: 10, weight: 700, color: PALETTE.inkSoft });
  });
  drawText(ctx, 'WASD MOVE · SHIFT SNEAK · MOUSE AIM · SPACE USE · E BANK/CAST OFF · 1-6 TOOLS · B BUY', cx, 562, {
    size: 10, weight: 800, align: 'center', color: PALETTE.tealDark,
  });
  drawText(ctx, 'ENTER START · CLICK ANY ROUND · M MUTE', cx, 580, { size: 9.5, weight: 700, align: 'center', color: PALETTE.inkSoft });
  ctx.restore();
}

function drawResultOverlay(ctx, world, ui) {
  const res = world.result;
  if (!res) return;
  const castoff = res.status === 'castoff';
  ctx.save();
  ctx.fillStyle = 'rgba(18, 60, 64, 0.62)';
  ctx.fillRect(VIEW.playX, VIEW.playY, VIEW.playW, VIEW.playH);
  const px = 234;
  const py = 104;
  const pw = 500;
  const ph = 432;
  panel(ctx, px, py, pw, ph, { fill: '#fff6e3', stroke: castoff ? PALETTE.ok : PALETTE.coral, radius: 16, lineWidth: 3 });
  const cx = px + pw / 2;
  const left = px + 26;
  const right = px + pw - 26;

  drawText(ctx, castoff ? 'CAST OFF!' : 'ROUND FAILED', cx, py + 46, {
    size: 34, weight: 900, family: FONT_DISPLAY, align: 'center', color: castoff ? PALETTE.tealDark : PALETTE.coralDark, letterSpacing: 1,
  });
  const reasonText = castoff
    ? `ROUND ${res.round} · ${world.round.name.toUpperCase()}`
    : res.reason === 'bell'
      ? 'THE TIDE BELL RANG - THE ARCHIVE FLOODED'
      : res.reason === 'lockdown'
        ? 'LOCKDOWN CLOSED THE HARBOR - ESCAPE TIMER EXPIRED'
        : 'THREE COLLARS - THE KEEPERS ESCORTED YOU OUT';
  drawText(ctx, reasonText, cx, py + 68, { size: 10.5, weight: 800, align: 'center', color: PALETTE.inkSoft, letterSpacing: 0.6 });

  for (let i = 0; i < 3; i += 1) {
    drawStar(ctx, cx - 44 + i * 44, py + 102, 19, i < res.stars, PALETTE.gold, '#d8c39a');
  }

  drawText(ctx, `SCORE ${formatMoney(res.score)}`, left, py + 152, { size: 23, weight: 900, color: PALETTE.ink });
  drawText(ctx, `PAR ${formatMoney(res.par)}`, right, py + 152, { size: 12, weight: 900, align: 'right', color: PALETTE.goldDark });
  ctx.fillStyle = '#d8bd93';
  ctx.fillRect(left, py + 163, right - left, 2);

  const b = res.breakdown;
  const lines = [
    ['PURSE KEPT', formatMoney(b.purse), PALETTE.ink],
    ['BANKED · SAFE', formatMoney(b.bankedValue), PALETTE.tealDark],
    ['NEAR-MISS BONUS', formatMoney(b.bonus), PALETTE.goldDark],
    ['CARRY AT RISK', `${formatMoney(b.carriedValue)} ${formatMultiplier(b.lossMult)} = ${formatMoney(b.exactLoss)}`, b.carriedValue > 0 ? PALETTE.coralDark : PALETTE.inkSoft],
  ];
  lines.forEach(([label, value, color], index) => {
    const ly = py + 184 + index * 19;
    drawText(ctx, label, left, ly, { size: 10.5, weight: 800, color: PALETTE.inkSoft, letterSpacing: 0.5 });
    drawText(ctx, value, right, ly, { size: 12, weight: 900, align: 'right', color });
  });
  if (res.stats.fines > 0) {
    drawText(ctx, `FINES PAID ${formatMoney(res.stats.fines)}`, left, py + 262, { size: 10, weight: 800, color: PALETTE.coralDark });
  }

  drawText(ctx, `TIME ${formatClock(res.time)} · NEAR MISSES ${res.nearMisses} · COLLARS ${res.collars} · MASKED NOISE ${res.maskedNoise}`, cx, py + 284, {
    size: 9.5, weight: 800, align: 'center', color: PALETTE.inkSoft, maxWidth: pw - 40,
  });
  drawText(ctx, `STEPS ${res.stats.steps} · NOISE ${res.stats.noises} · THROWS ${res.stats.throws} · FOGHORNS ${res.stats.foghorns} · SNUFFS ${res.stats.snuffs}`, cx, py + 302, {
    size: 9, weight: 700, align: 'center', color: PALETTE.inkSoft, maxWidth: pw - 40,
  });
  drawText(ctx, `SOFT SOLES ${res.stats.quietUses} · TIDE GLASS ${res.stats.reveals} · SPENT ${formatMoney(res.stats.spent)} · BANKED ${res.stats.banked}`, cx, py + 319, {
    size: 9, weight: 700, align: 'center', color: PALETTE.inkSoft, maxWidth: pw - 40,
  });

  let tip;
  if (castoff && world.roundIndex < ROUNDS.length - 1) {
    tip = `NEXT: ROUND ${world.roundIndex + 2} · ${ROUNDS[world.roundIndex + 1].name.toUpperCase()}`;
  } else if (castoff) {
    tip = 'CAMPAIGN COMPLETE - EVERY TIDE CHART IS YOURS';
  } else {
    tip = 'BANKED CHARTS ARE SAFE. CARRY SHOWS YOUR EXACT LOSS.';
  }
  drawText(ctx, tip, cx, py + 344, { size: 10.5, weight: 900, align: 'center', color: castoff ? PALETTE.tealDark : PALETTE.coralDark });

  for (const btn of resultButtons(world)) drawButton(ctx, btn, ui.hoverKey);
  drawText(ctx, 'ENTER CONFIRM · R RETRY · T TITLE', cx, py + 420, { size: 9, weight: 700, align: 'center', color: PALETTE.inkSoft });
  ctx.restore();
}

function drawPauseOverlay(ctx, world, ui) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 60, 64, 0.68)';
  ctx.fillRect(VIEW.playX, VIEW.playY, VIEW.playW, VIEW.playH);
  const px = 284;
  const py = 170;
  const pw = 400;
  const ph = 300;
  panel(ctx, px, py, pw, ph, { fill: '#fff6e3', stroke: PALETTE.tealDark, radius: 16, lineWidth: 3 });
  const cx = VIEW.playX + VIEW.playW / 2;
  drawText(ctx, 'PAUSED', cx, py + 48, { size: 32, weight: 900, family: FONT_DISPLAY, align: 'center', color: PALETTE.ink, letterSpacing: 2 });
  drawText(ctx, `ROUND ${world.round.id} · ${world.round.name.toUpperCase()}`, cx, py + 70, {
    size: 10.5, weight: 800, align: 'center', color: PALETTE.tealDark, letterSpacing: 0.8,
  });
  const lines = [
    'WASD / ARROWS move · SHIFT sneak · MOUSE aim',
    'SPACE or CLICK uses the selected tool',
    '1-6 select tool · B buys selected tool',
    'E banks carried charts or casts off at the skiff',
    'R restarts this round · M mutes sound',
  ];
  lines.forEach((line, index) => {
    drawText(ctx, line, cx, py + 104 + index * 20, { size: 10.5, weight: 700, align: 'center', color: PALETTE.inkSoft });
  });
  for (const btn of pauseButtons()) drawButton(ctx, btn, ui.hoverKey);
  ctx.restore();
}

export function drawHud(ctx, world, ui) {
  drawTopBar(ctx, world);
  drawLedger(ctx, world);
  drawRoster(ctx, world);
  drawToolbar(ctx, world, ui);
  if (world.status === 'playing' && !ui.paused) drawToasts(ctx, world);
  if (ui.paused) drawPauseOverlay(ctx, world, ui);
  else if (world.status !== 'playing') drawResultOverlay(ctx, world, ui);
}

export function drawTitleScreen(ctx, ui, save) {
  drawTitleOverlay(ctx, ui, save);
}
