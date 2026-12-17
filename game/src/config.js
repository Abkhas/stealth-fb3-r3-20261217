// Layout, scale and palette constants shared by simulation, renderer and tools.
export const W = 1024;
export const H = 640;

export const FIELD = { x: 0, y: 46, w: 736, h: 454 };
export const RAIL = { x: 744, y: 48, w: 280, h: 484 };
export const HEADER_H = 46;
export const NEAR_Y = 500;
export const NEAR_H = 32;
export const FOOTER_Y = 532;
export const FOOTER_H = 36;
export const CONTROLS_Y = 568;
export const CONTROLS_H = 32;
export const ROUTE_Y = 604;
export const ROUTE_H = 36;

export const GALLERY_COUNT = 48;
export const CYCLES_PER_GALLERY = 8;
export const LEVEL_COUNT = GALLERY_COUNT * CYCLES_PER_GALLERY;
export const MEDALS_PER_LEVEL = 3;
export const MEDAL_COUNT = LEVEL_COUNT * MEDALS_PER_LEVEL;
export const COVER_KIND_COUNT = 20;
export const GUARDS_PER_LEVEL = 4;
export const COVER_LEVEL_ID = 6;

export const PLAYER_RADIUS = 11;
export const PLAYER_SPEED = 128;
export const DASH_SPEED = 250;
export const GUARD_RADIUS = 18;
export const FIELD_MARGIN = 8;

export const C = {
  bg: '#0a0f17',
  header: '#0c131f',
  headerLine: '#2a3c57',
  rail: '#0d1625',
  railLine: '#2a3c57',
  railPanel: '#111d30',
  card: '#f4eddf',
  cardInk: '#141c28',
  cardSub: '#3d4858',
  cardLine: '#c9bfa9',
  text: '#f8f2e4',
  muted: '#b6c2d5',
  dim: '#7f8ea6',
  ink: '#111821',
  pill: '#fffaf0',
  pillInk: '#111821',
  floor: '#7b654c',
  floorAlt: '#705a43',
  floorLine: '#5e4b36',
  floorGlint: '#8d7659',
  moon: '#0a2a55',
  moonDeep: '#061b39',
  moonRim: '#6feaff',
  moonGlow: 'rgba(111,234,255,0.22)',
  cone: '#ff2525',
  coneEdge: '#ff7468',
  coneAlpha: 0.86,
  exit: '#1fe36c',
  exitDark: '#0b6f36',
  exitGlow: 'rgba(31,227,108,0.35)',
  gold: '#ffd24a',
  goldHot: '#fff1a8',
  goldDeep: '#9a5f0d',
  red: '#ff3e4c',
  redDark: '#5b1320',
  redDeeper: '#3d0c16',
  green: '#2ee68a',
  amber: '#ffb347',
  player: '#5ff2d0',
  playerDark: '#0b5a56',
  playerCream: '#fff3d2',
  smoke: 'rgba(210,220,235,0.72)',
  shadow: 'rgba(0,0,0,0.35)',
};

export const FONT = {
  ui: '"Segoe UI", "Trebuchet MS", Arial, sans-serif',
  display: 'Georgia, "Times New Roman", serif',
  mono: '"Consolas", "Courier New", monospace',
};
