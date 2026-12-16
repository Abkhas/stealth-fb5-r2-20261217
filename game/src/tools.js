// Six priced tools: throwables, foghorn masking, lamp snuffer, soft soles and tide glass.
import { TOOLS, TOOL_BY_ID } from './config.js';
import { douseLamp, nearestLamp } from './light.js';

export function createToolState() {
  return {
    inventory: Object.fromEntries(TOOLS.map((tool) => [tool.id, 1])),
    cooldowns: Object.fromEntries(TOOLS.map((tool) => [tool.id, 0])),
    active: { foghorn: 0, softsoles: 0, tideglass: 0 },
    selected: 'clicker',
    throws: [],
    lastUsed: null,
  };
}

export function buyTool(world, toolId) {
  const tool = TOOL_BY_ID[toolId];
  if (!tool) return false;
  if (world.purse < tool.price) {
    world.toast(`NEED ${tool.price} FOR ${tool.name}`, 'warn');
    return false;
  }
  if (world.tools.inventory[toolId] >= 3) {
    world.toast(`MAX 3 ${tool.name}`, 'warn');
    return false;
  }
  world.purse -= tool.price;
  world.tools.inventory[toolId] += 1;
  world.tools.selected = toolId;
  world.stats.spent += tool.price;
  world.sound('buy');
  world.toast(`BOUGHT ${tool.label.toUpperCase()} -$${tool.price}`, 'buy');
  return true;
}

export function useTool(world, toolId, aimAngle) {
  const tool = TOOL_BY_ID[toolId];
  if (!tool) return false;
  const state = world.tools;
  if (state.cooldowns[toolId] > 0) return false;
  if (state.inventory[toolId] <= 0) {
    world.toast(`NO ${tool.name} - BUY ONE BELOW`, 'warn');
    return false;
  }
  const player = world.player;
  const level = world.level;

  if (tool.kind === 'throw') {
    state.inventory[toolId] -= 1;
    state.cooldowns[toolId] = 0.32;
    state.selected = toolId;
    const startX = player.x + Math.cos(aimAngle) * 14;
    const startY = player.y + Math.sin(aimAngle) * 14;
    const blocked = level.grid.pointBlocked(startX, startY);
    if (blocked) {
      world.emitNoise({ x: player.x, y: player.y, radius: tool.noise, kind: 'clatter', label: tool.label.toUpperCase() });
    } else {
      state.throws.push({
        toolId,
        x: startX,
        y: startY,
        lastX: startX,
        lastY: startY,
        vx: Math.cos(aimAngle) * 340,
        vy: Math.sin(aimAngle) * 340,
        radius: 5,
        noise: tool.noise,
        life: 1.35,
        trail: [{ x: startX, y: startY }],
        spin: 0,
      });
    }
    world.stats.throws += 1;
    state.lastUsed = toolId;
    world.sound('throw');
    return true;
  }

  if (tool.kind === 'mask') {
    state.inventory[toolId] -= 1;
    state.cooldowns[toolId] = 0.5;
    state.active.foghorn = 6;
    state.selected = toolId;
    state.lastUsed = toolId;
    world.foghornPulse = 1;
    world.stats.foghorns += 1;
    world.sound('foghorn');
    world.toast('FOG BELL: ALL NOISE MASKED 6s', 'tool');
    return true;
  }

  if (tool.kind === 'lamp') {
    const target = nearestLamp(level, world.mouse.x, world.mouse.y, world.time, 96);
    if (!target) {
      world.toast('AIM AT A LIT LAMP TO SNUFF IT', 'warn');
      return false;
    }
    state.inventory[toolId] -= 1;
    state.cooldowns[toolId] = 0.5;
    state.selected = toolId;
    state.lastUsed = toolId;
    douseLamp(target.lamp, world.time, 12);
    world.lampPuffs.push({ x: target.lamp.x, y: target.lamp.y, t: 0, life: 0.9 });
    world.stats.snuffs += 1;
    world.sound('snuff');
    world.toast(`SNUFFED ${target.lamp.label.toUpperCase()} LAMP 12s`, 'tool');
    return true;
  }

  if (tool.kind === 'quiet') {
    state.inventory[toolId] -= 1;
    state.cooldowns[toolId] = 0.5;
    state.active.softsoles = 8;
    state.selected = toolId;
    state.lastUsed = toolId;
    world.stats.quietUses += 1;
    world.sound('soft');
    world.toast('SOFT SOLES: FOOTSTEPS SILENCED 8s', 'tool');
    return true;
  }

  if (tool.kind === 'reveal') {
    state.inventory[toolId] -= 1;
    state.cooldowns[toolId] = 0.5;
    state.active.tideglass = 7;
    state.selected = toolId;
    state.lastUsed = toolId;
    world.stats.reveals += 1;
    world.sound('reveal');
    world.toast('TIDE GLASS: PATROLS REVEALED 7s', 'tool');
    return true;
  }

  return false;
}

function landThrow(world, proj) {
  world.emitNoise({
    x: proj.lastX,
    y: proj.lastY,
    radius: proj.noise,
    kind: 'clatter',
    label: TOOL_BY_ID[proj.toolId].label.toUpperCase(),
  });
  world.stats.clatter += 1;
  world.clatterPops.push({ x: proj.lastX, y: proj.lastY, t: 0, life: 0.5 });
}

export function updateTools(world, dt) {
  const state = world.tools;
  for (const tool of TOOLS) {
    if (state.cooldowns[tool.id] > 0) state.cooldowns[tool.id] = Math.max(0, state.cooldowns[tool.id] - dt);
  }
  for (const key of Object.keys(state.active)) {
    if (state.active[key] > 0) state.active[key] = Math.max(0, state.active[key] - dt);
  }
  const level = world.level;
  const remaining = [];
  for (const proj of state.throws) {
    proj.life -= dt;
    proj.spin += dt * 14;
    const nx = proj.x + proj.vx * dt;
    const ny = proj.y + proj.vy * dt;
    const hit = level.grid.pointBlocked(nx, ny) || nx < 4 || ny < 4 || nx > level.width - 4 || ny > level.height - 4;
    if (hit || proj.life <= 0) {
      landThrow(world, proj);
      continue;
    }
    proj.x = nx;
    proj.y = ny;
    proj.lastX = nx;
    proj.lastY = ny;
    proj.trail.push({ x: nx, y: ny });
    if (proj.trail.length > 9) proj.trail.shift();
    remaining.push(proj);
  }
  state.throws = remaining;
}

export function maskActive(world) {
  return world.tools.active.foghorn > 0;
}

export function softSolesActive(world) {
  return world.tools.active.softsoles > 0;
}

export function tideGlassActive(world) {
  return world.tools.active.tideglass > 0;
}

export function ownedToolCount(world) {
  return TOOLS.reduce((sum, tool) => sum + world.tools.inventory[tool.id], 0);
}
