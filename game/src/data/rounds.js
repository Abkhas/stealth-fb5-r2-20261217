// Fourteen tides: names, keeper rosters, chart spots, bell limits, par and layout variants.
import { STIPEND } from '../config.js';

export const CHART_SPOTS = {
  vault: { x: 300, y: 56 },
  leftTop: { x: 240, y: 140 },
  rightTop: { x: 360, y: 140 },
  leftMid: { x: 240, y: 360 },
  rightMid: { x: 360, y: 360 },
  outerL: { x: 116, y: 130 },
  outerR: { x: 484, y: 130 },
  outerLowL: { x: 116, y: 360 },
  outerLowR: { x: 484, y: 360 },
  midL: { x: 180, y: 300 },
  midR: { x: 420, y: 300 },
  bottom: { x: 300, y: 432 },
  belowStair: { x: 300, y: 416 },
};

const CHART_NAMES = [
  'Dawn Highwater', 'Spring Ebb', 'Neap Drift', 'Harvest Tide', 'Salt Stair Soundings', 'Bell Buoy Ledger',
  'Fog Bank Table', 'Keeper’s Correction', 'North Shoal Curve', 'Moonpull Index', 'Low Water Margin', 'Gull Rock Passage',
  'Tidewatch Roll', 'Brass Gauge Sheet', 'Curator’s Inset', 'Apprentice’s Scratch', 'Vault Master Chart', 'Harbor Mouth Depths',
  'Rip Current Notes', 'Anchor Line Table', 'Skiff Draft Card', 'Lighthouse Arc', 'Dawn Bell Curve', 'Saltwind Margin',
  'Highwater Vault', 'Ebbline Addendum', 'Reef Shadow Chart', 'Cove Soundings', 'Pier Head Table', 'Last Light Ledger',
  'First Tide Folio', 'Keeper’s Margin', 'Fog Bell Sequence', 'Tide Glass Readings', 'Outer Bar Draft', 'Inner Channel Map',
  'Drowned Index', 'Shoal Marker Roll', 'Dawn Current Sheet', 'High Tide Errata', 'Salt Archive Plate', 'Final Ebb Chart',
];

const ROUND_DEFS = [
  { name: 'First Light', sub: 'The skiff is still tied. Learn the stacks.', spots: ['leftTop', 'rightMid', 'vault'], extras: ['A', 'C'], lampsOff: [] },
  { name: 'The Salt Stair', sub: 'A narrow climb beside the lightwell.', spots: ['outerL', 'belowStair', 'vault'], extras: ['B', 'D'], lampsOff: [2] },
  { name: 'Bellringer’s Loft', sub: 'Sharp ears up in the gallery.', spots: ['rightTop', 'leftMid', 'bottom'], extras: ['A', 'D'], lampsOff: [0] },
  { name: 'Rug & Rafter', sub: 'Soft carpets, hard corners.', spots: ['midL', 'outerR', 'vault'], extras: ['B', 'C'], lampsOff: [1] },
  { name: 'The Brass Grating', sub: 'Every step rings below the stair.', spots: ['outerLowL', 'rightTop', 'belowStair'], extras: ['A', 'F'], lampsOff: [] },
  { name: 'Keeper’s Ledger', sub: 'The senior wardens compare notes.', spots: ['leftTop', 'midR', 'vault'], extras: ['C', 'D'], lampsOff: [2] },
  { name: 'Six Lanterns', sub: 'Six keepers walk the midnight-to-dawn shift.', spots: ['outerR', 'leftMid', 'bottom'], extras: ['A', 'B', 'D'], lampsOff: [0] },
  { name: 'The Fog Bell', sub: 'Mask your steps under the horn.', spots: ['rightMid', 'outerL', 'vault'], extras: ['C', 'E'], lampsOff: [1] },
  { name: 'Curator’s Gallery', sub: 'A long gaze sweeps the whole archive.', spots: ['midL', 'rightTop', 'belowStair'], extras: ['B', 'F'], lampsOff: [] },
  { name: 'Tidewatch Turn', sub: 'Fast boots on the outer loop.', spots: ['outerLowR', 'leftTop', 'bottom'], extras: ['A', 'D'], lampsOff: [3] },
  { name: 'The Drowned Index', sub: 'Water in the lower stacks.', spots: ['rightTop', 'outerLowL', 'vault'], extras: ['B', 'C'], lampsOff: [2] },
  { name: 'Apprentice Hour', sub: 'Quick eyes, short fuses.', spots: ['midR', 'leftMid', 'belowStair'], extras: ['A', 'F'], lampsOff: [1] },
  { name: 'High Water Vault', sub: 'The master chart sits in the top alcove.', spots: ['outerR', 'rightMid', 'vault'], extras: ['B', 'D'], lampsOff: [0] },
  { name: 'Last Light, First Tide', sub: 'Six keepers close the archive at dawn.', spots: ['leftTop', 'midL', 'bottom'], extras: ['A', 'C', 'F'], lampsOff: [3] },
];

const ROSTER_GROUPS = [
  ['k01', 'k02', 'k03', 'k04', 'k05'],
  ['k06', 'k07', 'k08', 'k09', 'k10'],
  ['k11', 'k12', 'k13', 'k14', 'k15'],
  ['k16', 'k17', 'k18', 'k19', 'k20'],
  ['k21', 'k22', 'k23', 'k24', 'k25'],
  ['k26', 'k27', 'k28', 'k29', 'k30'],
  ['k31', 'k32', 'k33', 'k34', 'k35', 'k36'],
  ['k37', 'k38', 'k39', 'k40', 'k41'],
  ['k42', 'k43', 'k44', 'k45', 'k46'],
  ['k47', 'k48', 'k49', 'k50', 'k51'],
  ['k52', 'k53', 'k54', 'k55', 'k56'],
  ['k57', 'k58', 'k59', 'k60', 'k61'],
  ['k62', 'k63', 'k64', 'k65', 'k66'],
  ['k67', 'k68', 'k69', 'k70', 'k71', 'k72'],
];

export const ROUNDS = ROUND_DEFS.map((def, index) => {
  const round = index + 1;
  const values = [50 + round * 4, 65 + round * 5, 80 + round * 6];
  const weights = [5, 7, 9];
  const chartBase = index * 3;
  const charts = def.spots.map((spotKey, chartIndex) => ({
    id: `r${round}c${chartIndex + 1}`,
    name: CHART_NAMES[chartBase + chartIndex],
    spot: CHART_SPOTS[spotKey],
    value: values[chartIndex],
    weight: weights[chartIndex],
  }));
  return {
    id: round,
    name: def.name,
    sub: def.sub,
    bell: 220 - round * 4,
    charts,
    par: STIPEND + values.reduce((sum, value) => sum + value, 0),
    extras: def.extras,
    lampsOff: def.lampsOff,
    guardIds: ROSTER_GROUPS[index],
    surfaceVariant: index % 3,
  };
});

export const TOTAL_ROUNDS = ROUNDS.length;
export const TOTAL_KEEPERS = ROSTER_GROUPS.reduce((sum, group) => sum + group.length, 0);
