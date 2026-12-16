// Central tuning, layout and palette for BLINDEYE AUCTION.
export const VIEW = {
  width: 1024,
  height: 640,
  topH: 64,
  ledgerW: 184,
  playX: 184,
  playY: 64,
  playW: 600,
  playH: 512,
  toolY: 576,
  toolH: 64,
  rosterX: 784,
  rosterW: 240,
  rosterY: 64,
  rosterH: 576,
};

export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;
export const STIPEND = 50;
export const REQUIRED_CHARTS = 2;

export const PLAYER = {
  radius: 9,
  speed: 132,
  sneakSpeed: 78,
  weightSlowPerKg: 0.012,
  maxWeightSlow: 0.38,
  grace: 2.2,
  strikes: 3,
  nearMissArm: 60,
  nearMissClear: 20,
  nearMissBonus: 25,
  nearMissBoost: 3,
  footstepInterval: 0.34,
  sneakInterval: 0.5,
};

export const GUARD = {
  radius: 10,
  turnRate: 2.8,
  pauseMin: 0.5,
  pauseMax: 1.5,
  investigateLook: 2.6,
  chaseGiveUp: 5.0,
  collarRange: 22,
  suspicionDecay: 24,
  suspicionDecayFar: 32,
  baseSuspicionRate: 44,
  closeNoticeRange: 34,
  closeNoticeRate: 14,
};

export const ALARM = {
  max: 3,
  lockdown: 38,
  decayDelay: 7,
  decayStep: 5,
  speedBoost: 0.18,
  coneBoost: 0.1,
};

export const LOSS_MULT = [1.0, 1.5, 2.0, 2.5];

export const TOOLS = [
  { id: 'clicker', key: '1', name: 'CLICKER', price: 12, kind: 'throw', noise: 170, label: 'Brass Clicker', desc: 'Throw a soft clatter to draw one keeper.' },
  { id: 'whistle', key: '2', name: 'WHISTLE', price: 18, kind: 'throw', noise: 270, label: 'Gull Whistle', desc: 'Throw a loud clatter that pulls nearby keepers.' },
  { id: 'foghorn', key: '3', name: 'FOGHORN', price: 30, kind: 'mask', label: 'Fog Bell', desc: 'Mask all noise for 6 seconds.' },
  { id: 'snuffer', key: '4', name: 'SNUFFER', price: 22, kind: 'lamp', label: 'Lamp Snuffer', desc: 'Douse a lamp near the cursor for 12 seconds.' },
  { id: 'softsoles', key: '5', name: 'SOFT SOLES', price: 16, kind: 'quiet', label: 'Soft Soles', desc: 'Silence footsteps for 8 seconds.' },
  { id: 'tideglass', key: '6', name: 'TIDE GLASS', price: 20, kind: 'reveal', label: 'Tide Glass', desc: 'Reveal patrol routes and learned stops for 7 seconds.' },
];

export const TOOL_BY_ID = Object.fromEntries(TOOLS.map((tool) => [tool.id, tool]));

export const SURFACES = {
  stone: { label: 'STONE', noise: 1.0, fill: '#efd9b4', line: '#d8bd93' },
  wood: { label: 'DOCK', noise: 0.85, fill: '#c98b58', line: '#a66a3c' },
  rug: { label: 'RUG', noise: 0.55, fill: '#d76d5a', line: '#b94f43' },
  grate: { label: 'GRATE', noise: 1.7, fill: '#d9a441', line: '#8b641d' },
  water: { label: 'WATER', noise: 2.2, fill: '#57c4c4', line: '#2f9d9f' },
};

export const PALETTE = {
  backdrop: '#f7c98b',
  dawnTop: '#ffe4a8',
  dawnBottom: '#ff9d73',
  sea: '#3fb7b4',
  seaDeep: '#1f7f86',
  panel: '#fff6e3',
  panelAlt: '#fbe9c8',
  panelEdge: '#1f6f73',
  panelShadow: 'rgba(82, 45, 22, 0.18)',
  ink: '#173f43',
  inkSoft: '#3c5f60',
  coral: '#e85d3f',
  coralDark: '#b53a28',
  gold: '#f2b134',
  goldDark: '#9a6a12',
  teal: '#1f8a8a',
  tealDark: '#155f63',
  mint: '#8fe0c4',
  cream: '#fffaf0',
  floor: '#f0d7ad',
  floorAlt: '#e8cb9a',
  floorLine: '#d2b07d',
  shelf: '#b65f3b',
  shelfDark: '#7d3e28',
  shelfTop: '#d98a5d',
  bookTeal: '#2e8f8d',
  bookGold: '#e3ad3e',
  bookCream: '#f7e5bd',
  bookPlum: '#8b4d78',
  stair: '#c98f4b',
  stairDark: '#8d5a28',
  shadow: 'rgba(24, 86, 104, 0.30)',
  shadowDeep: 'rgba(18, 66, 88, 0.42)',
  light: 'rgba(255, 224, 128, 0.34)',
  lightStrong: 'rgba(255, 235, 158, 0.48)',
  player: '#23305f',
  playerScarf: '#ffcf4a',
  playerOutline: '#fff8e8',
  chart: '#fff1c9',
  chartRibbon: '#e85d3f',
  skiff: '#2f9d7a',
  skiffDark: '#1f6f57',
  alarm: '#e23d2e',
  ok: '#2b9d6f',
  white: '#ffffff',
  black: '#102c30',
};

export const FONT = 'system-ui, "Trebuchet MS", "Segoe UI", sans-serif';
export const FONT_DISPLAY = '"Trebuchet MS", system-ui, "Segoe UI", sans-serif';

export const SAVE_KEY = 'blindege-auction-save-v1';
