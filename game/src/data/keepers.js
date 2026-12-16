// Seven keeper kinds and the 72 named keepers who work the lighthouse archive.
export const KINDS = {
  lamplighter: {
    label: 'Lamplighter', short: 'LAMP', color: '#f59e0b', dark: '#9a5b05',
    coneLen: 230, fovDeg: 64, speed: 44, hearing: 1.0, turnRate: 2.7,
    pauseMin: 0.5, pauseMax: 1.4, note: 'Carries a warm lamp; steady walker.',
  },
  bellringer: {
    label: 'Bellringer', short: 'BELL', color: '#e85d3f', dark: '#9c3320',
    coneLen: 180, fovDeg: 72, speed: 50, hearing: 1.65, turnRate: 3.0,
    pauseMin: 0.4, pauseMax: 1.1, note: 'Sharp ears; hears clatter from far off.',
  },
  archivist: {
    label: 'Archivist', short: 'ARCH', color: '#1f8a8a', dark: '#12595c',
    coneLen: 280, fovDeg: 40, speed: 34, hearing: 0.9, turnRate: 2.2,
    pauseMin: 0.9, pauseMax: 2.0, note: 'Long narrow gaze down the stacks.',
  },
  tidewatch: {
    label: 'Tidewatch', short: 'TIDE', color: '#3b82c4', dark: '#23517f',
    coneLen: 210, fovDeg: 66, speed: 62, hearing: 1.1, turnRate: 3.1,
    pauseMin: 0.3, pauseMax: 0.9, note: 'Fast boots on the gallery loop.',
  },
  keeper: {
    label: 'Keeper', short: 'KEEP', color: '#7c4d8f', dark: '#4d2c5c',
    coneLen: 260, fovDeg: 58, speed: 40, hearing: 1.0, turnRate: 2.5,
    pauseMin: 0.6, pauseMax: 1.6, note: 'Senior warden; broad cone, patient.',
  },
  curator: {
    label: 'Curator', short: 'CURA', color: '#c28a1a', dark: '#7d570c',
    coneLen: 320, fovDeg: 46, speed: 32, hearing: 0.8, turnRate: 2.0,
    pauseMin: 1.0, pauseMax: 2.2, note: 'Huge lantern gaze; slow to turn.',
  },
  apprentice: {
    label: 'Apprentice', short: 'APPR', color: '#d65a8a', dark: '#8f3158',
    coneLen: 170, fovDeg: 80, speed: 58, hearing: 1.3, turnRate: 3.3,
    pauseMin: 0.3, pauseMax: 0.9, note: 'Jittery and quick; short wide cone.',
  },
};

export const KIND_LIST = Object.keys(KINDS);

const RAW = [
  ['Mira Thistle', 'lamplighter'], ['Oren Pike', 'tidewatch'], ['Hattie Quill', 'archivist'], ['Bramble Coak', 'bellringer'], ['Silas Rook', 'keeper'],
  ['Nessa Marrow', 'apprentice'], ['Tobin Larch', 'lamplighter'], ['Wren Hallow', 'archivist'], ['Garrick Fen', 'tidewatch'], ['Ottilie Vane', 'curator'],
  ['Pim Bellwether', 'bellringer'], ['Cora Salt', 'lamplighter'], ['Dunstan Reeve', 'keeper'], ['Effie Gorse', 'apprentice'], ['Hollis Tarn', 'archivist'],
  ['Juniper Wick', 'lamplighter'], ['Cassian Moor', 'tidewatch'], ['Lottie Bramble', 'bellringer'], ['Ambrose Kettle', 'curator'], ['Fenella Dune', 'apprentice'],
  ['Rook Sable', 'keeper'], ['Tilly March', 'archivist'], ['Osric Grate', 'bellringer'], ['Maren Shoal', 'tidewatch'], ['Pip Clover', 'apprentice'],
  ['Verity Quince', 'curator'], ['Aldous Fenwick', 'keeper'], ['Nell Sedge', 'lamplighter'], ['Barnaby Rill', 'tidewatch'], ['Posy Ledger', 'archivist'],
  ['Gideon Vault', 'keeper'], ['Rosalind Mure', 'curator'], ['Tam Fen', 'apprentice'], ['Ulric Strand', 'lamplighter'], ['Willa Chime', 'bellringer'], ['Xander Pool', 'tidewatch'],
  ['Yarrow Mist', 'archivist'], ['Zephyr Cask', 'tidewatch'], ['Agnes Tallow', 'lamplighter'], ['Bertram Hull', 'keeper'], ['Cleo Fathom', 'apprentice'],
  ['Dax Gallery', 'curator'], ['Elspeth Nook', 'archivist'], ['Finch Marlow', 'bellringer'], ['Greer Tidal', 'tidewatch'], ['Hesper Lamp', 'lamplighter'],
  ['Ivo Current', 'tidewatch'], ['Jessamy Fold', 'curator'], ['Kael Ropes', 'apprentice'], ['Linnet Ash', 'lamplighter'], ['Morrow Keel', 'keeper'],
  ['Nerissa Brine', 'archivist'], ['Obadiah Stack', 'keeper'], ['Perrin Wisp', 'lamplighter'], ['Quilla Sound', 'bellringer'], ['Rowan Drift', 'tidewatch'],
  ['Sabine Quick', 'apprentice'], ['Thaddeus Loom', 'curator'], ['Una Spark', 'lamplighter'], ['Vance Hollow', 'keeper'], ['Wynn Parch', 'archivist'],
  ['Xenia Crest', 'tidewatch'], ['Yorick Bell', 'bellringer'], ['Zora Tide', 'curator'], ['Alaric Step', 'keeper'], ['Briony Leaf', 'lamplighter'],
  ['Caspian Dawn', 'keeper'], ['Delphine Chart', 'curator'], ['Emeric Fog', 'bellringer'], ['Fiora Glass', 'archivist'], ['Gulliver Pier', 'tidewatch'], ['Hyacinth Wick', 'apprentice'],
];

export const KEEPERS = RAW.map(([name, kind], index) => ({
  id: `k${String(index + 1).padStart(2, '0')}`,
  name,
  kind,
}));

export const KEEPER_BY_ID = Object.fromEntries(KEEPERS.map((keeper) => [keeper.id, keeper]));
