// Tuning numbers and colours for Nadia and the Midnight Bakery.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const SUNRISE_SECONDS = 300; // five minutes of night to bake the Dawn Loaf
export const BAKE_SECONDS = 6;
export const WALK_SPEED = 150;
export const DIALOGUE_SECONDS = 4.5;

export const WALK = { minX: 60, maxX: 1220, minY: 480, maxY: 630 };

export const PALETTE = {
  wall: '#8a6a4f',
  wallDark: '#6e523c',
  floor: '#7a5233',
  floorDark: '#5f3f27',
  beam: '#4a3220',
  counter: '#9c6b3f',
  counterDark: '#7d5432',
  rug: '#a33b3b',
  rugEdge: '#7e2c2c',
  ovenBrick: '#9a4a38',
  ovenBrickDark: '#7c382a',
  ovenMouth: '#1c0f0a',
  fire: '#ff9a2a',
  fireCore: '#ffd94d',
  nightSky: '#101a3a',
  nightSkyTop: '#060a1e',
  dawnSky: '#ffb347',
  dawnSkyTop: '#ff7e5f',
  moon: '#f5eeda',
  parchment: '#f2e3c2',
  parchmentDark: '#d9c49a',
  ink: '#3a2a1a',
  strip: '#2c1e12',
  stripSlot: '#43301d',
  gold: '#f2c94c',
  nadiaDress: '#f3e6cf',
  nadiaApron: '#2e7f7a',
  nadiaHair: '#4a2f1d',
  ghost: 'rgba(240, 244, 255, 0.85)',
  cat: '#e08a3c',
};

export const FONT = '"Georgia", "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const ITEMS = {
  moonflour: { name: 'Moonflour', color: '#f5eeda' },
  starsugar: { name: 'Star-sugar', color: '#cfe4ff' },
  emberyeast: { name: 'Ember Yeast', color: '#ff8a3c' },
  matches: { name: 'Matches', color: '#d94f3d' },
  pantrykey: { name: 'Pantry Key', color: '#f2c94c' },
  dough: { name: 'Dough', color: '#e8d3a8' },
  dawnloaf: { name: 'Dawn Loaf', color: '#c98a3c' },
};
export const ITEM_ORDER = ['moonflour', 'starsugar', 'emberyeast', 'matches', 'pantrykey', 'dough', 'dawnloaf'];
