// Tide chart inventory, weight, banking, loss multipliers and star scoring.
import { LOSS_MULT, REQUIRED_CHARTS } from './config.js';

export function carriedCharts(charts) {
  return charts.filter((chart) => chart.state === 'carried');
}

export function bankedCharts(charts) {
  return charts.filter((chart) => chart.state === 'banked');
}

export function worldCharts(charts) {
  return charts.filter((chart) => chart.state === 'world');
}

export function carriedWeight(charts) {
  return carriedCharts(charts).reduce((sum, chart) => sum + chart.weight, 0);
}

export function carriedValue(charts) {
  return carriedCharts(charts).reduce((sum, chart) => sum + chart.value, 0);
}

export function bankedValue(charts) {
  return bankedCharts(charts).reduce((sum, chart) => sum + chart.value, 0);
}

export function lossMultiplier(alarmLevel) {
  return LOSS_MULT[Math.max(0, Math.min(LOSS_MULT.length - 1, alarmLevel))];
}

export function exactLoss(charts, alarmLevel) {
  return carriedValue(charts) * lossMultiplier(alarmLevel);
}

export function canCastOff(charts) {
  return bankedCharts(charts).length >= REQUIRED_CHARTS;
}

export function pickupChart(chart, player, time) {
  if (chart.state !== 'world') return false;
  chart.state = 'carried';
  chart.pickedAt = time;
  chart.x = player.x;
  chart.y = player.y;
  return true;
}

export function bankAll(charts) {
  const carried = carriedCharts(charts);
  if (carried.length === 0) return { count: 0, value: 0 };
  let value = 0;
  for (const chart of carried) {
    chart.state = 'banked';
    value += chart.value;
  }
  return { count: carried.length, value };
}

export function loseCarried(charts) {
  const carried = carriedCharts(charts);
  if (carried.length === 0) return { count: 0, value: 0 };
  let value = 0;
  for (const chart of carried) {
    chart.state = 'lost';
    value += chart.value;
  }
  return { count: carried.length, value };
}

export function starsFor(score, par) {
  if (score >= par) return 3;
  if (score >= par * 0.8) return 2;
  if (score >= par * 0.5) return 1;
  return 0;
}

export function formatMoney(value) {
  const rounded = Math.round(value * 100) / 100;
  return `$${Number.isInteger(rounded) ? rounded : rounded.toFixed(2)}`;
}

export function formatMultiplier(value) {
  return `×${Number.isInteger(value) ? value : value.toFixed(1)}`;
}
