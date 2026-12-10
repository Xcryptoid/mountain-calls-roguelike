// Every tuning number, colour, name and fixed text for The Ninefold Pass in one
// place, so the rest of the game never hard-codes a value it should share. The
// playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The map: nine regions in a 3 by 3 grid, each REGION_W by REGION_H tiles.
export const MAP = { cols: 54, rows: 27, regionCols: 3, regionRows: 3 };
export const REGION_W = 18;
export const REGION_H = 9;

export const REGION_NAMES = [
  'Trailhead',
  'Pine Steps',
  'Fox Hollow',
  'The Scree',
  'Lantern Deep',
  'The Switchbacks',
  'Riverbend',
  'The Old Shrine',
  'The Summit Hollow',
];

/** Short labels for the 3 by 3 region grid in the side panel. */
export const REGION_SHORT = [
  'Trailhead',
  'Pine Steps',
  'Fox Hollow',
  'The Scree',
  'Lantern Deep',
  'Switchbacks',
  'Riverbend',
  'Old Shrine',
  'Summit',
];

// Tiles. Walls and trees block; scree blocks without Iron Boots; the dark gate
// blocks without the Ember Lantern; rockfall blocks always.
export const TILE = {
  WALL: '#',
  FLOOR: '.',
  MEADOW: ',',
  PINE: 'T',
  SCREE: '^',
  STREAM: '~',
  BRIDGE: '=',
  DOOR: '+',
  DARK_GATE: 'D',
  SHRINE: '%',
  CLUE_STONE: '?',
  GEAR: '!',
  QUEST: '$',
  THORN: '*',
  ROCKFALL: 'X',
};

export const PLAYER = { hp: 10, rations: 2, glyph: '@' };

export const FOE = {
  wolf: { glyph: 'w', name: 'ridge wolf', hp: 3, dmg: 1, alert: 4 },
  mite: { glyph: 'm', name: 'cave mite', hp: 2, dmg: 1, alert: 3 },
  crow: { glyph: 'c', name: 'stone crow', hp: 2, dmg: 1, alert: 6 },
  warden: { glyph: '&', name: 'stone warden', hp: 6, dmg: 2, alert: 5, stationary: true },
  beast: { glyph: '&', name: 'the Gloommaw', hp: 8, dmg: 2, alert: 6, stationary: true },
};

export const GEAR = {
  lantern: { glyph: '!', name: 'Ember Lantern', blurb: 'its flame opens the dark tunnel' },
  boots: { glyph: '!', name: 'Iron Boots', blurb: 'their grip holds on the scree' },
  blade: { glyph: '!', name: 'Ashen Blade', blurb: 'it can settle what guards the quest' },
};

export const PALETTE = {
  backdrop: '#0b0e14',
  panel: '#141a26',
  panelEdge: '#2c3a52',
  text: '#e8ecf3',
  muted: '#93a0b5',
  dim: '#5d6b82',
  gold: '#ffd75e',
  green: '#7ddc8a',
  red: '#e5534b',
  blue: '#6cb6ff',
  purple: '#c9a7ff',
  floor: '#aab4c4',
  meadow: '#7fae7a',
  wall: '#4a5a74',
  pine: '#4f9e5f',
  scree: '#b09a7a',
  stream: '#5fa8c9',
  door: '#d8b26a',
  thorn: '#c96a8a',
  rockfall: '#8a7a6a',
  quest: '#ffd75e',
  foe: '#ff9d6b',
  beast: '#ff6b6b',
  player: '#ffd75e',
};

export const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace';

export const CREDITS = 'An original game by Xcryptoid · ASCII only · no art packs · no network';
