// Level generator: 48 galleries x 8 moon cycles = 384 deterministic levels.
import { COVER_LEVEL_ID, GALLERY_COUNT, CYCLES_PER_GALLERY, LEVEL_COUNT } from '../config.js';
import { GALLERIES, FLOOR_TONES, galleryForLevel } from '../data/galleries.js';
import { COVER_KINDS } from '../data/coverKinds.js';
import { STATUE_GUARDS } from '../data/statueGuards.js';
import { RNG, levelSeed } from '../engine/random.js';
import { deg } from '../engine/math.js';
import { collidesAny } from './collision.js';
import { coverList } from './cover.js';
import { coverRects } from './collision.js';
import { makeBand } from './moonpatch.js';
import { buildRoute, sanitizeRoute } from '../actors/patrol.js';
import { GUARD_RADIUS } from '../config.js';

const RELICS = [
  'Onyx Idol', 'Moon Chalice', 'Amber Lyre', 'Basalt Crown',
  'Ivory Compass', 'Gilt Scarab', 'Opal Mirror', 'Silver Owl',
  'Jade Astrolabe', 'Pearl Casket', 'Bronze Key', 'Crystal Moth',
];

const COVER_SPECS = [
  { kind: 'sarcophagus', x: 170, y: 96, w: 90, h: 52 },
  { kind: 'vitrine', x: 24, y: 224, w: 86, h: 64 },
  { kind: 'column', x: 240, y: 350, w: 60, h: 70 },
  { kind: 'desk', x: 495, y: 96, w: 70, h: 50 },
  { kind: 'glasscase', x: 500, y: 240, w: 80, h: 52 },
  { kind: 'rope', x: 10, y: 294, w: 68, h: 38 },
  { kind: 'tapestry', x: 610, y: 104, w: 64, h: 44 },
];

const COVER_GUARDS = [
  { role: 0, name: 'Aurel', x: 300, y: 150, angle: deg(40), fov: deg(54), range: 120, state: 'turns', stateTimer: 0.8, label: { x: 270, y: 96 } },
  { role: 1, name: 'Bram', x: 440, y: 360, angle: deg(200), fov: deg(52), range: 110, state: 'looks away', stateTimer: 1.4, label: { x: 306, y: 386 } },
  { role: 2, name: 'Ceres', x: 680, y: 255, angle: deg(215), fov: deg(50), range: 118, state: 'losing interest', stateTimer: 2.4, suspicion: 0.82, memory: 1, label: { x: 500, y: 300 } },
  { role: 3, name: 'Dorian', x: 90, y: 190, angle: deg(45), fov: deg(54), range: 110, state: 'looks away', stateTimer: 1.4, label: { x: 120, y: 160 } },
];

const SLOTS = [
  { id: 'A', x: [168, 172], y: [96, 100], w: 90, h: 52, maxW: 94, maxH: 54 },
  { id: 'B', x: [22, 26], y: [222, 226], w: 84, h: 62, maxW: 88, maxH: 64 },
  { id: 'C', x: [238, 242], y: [348, 352], w: 58, h: 68, maxW: 62, maxH: 70 },
  { id: 'D', x: [493, 497], y: [96, 100], w: 68, h: 48, maxW: 72, maxH: 50 },
  { id: 'E', x: [498, 502], y: [238, 242], w: 78, h: 50, maxW: 82, maxH: 54 },
  { id: 'F', x: [10, 12], y: [296, 296], w: 66, h: 36, maxW: 68, maxH: 38 },
  { id: 'G', x: [608, 612], y: [104, 108], w: 62, h: 42, maxW: 64, maxH: 44 },
];

const ROLE_BASE = [
  { x: 300, y: 150 },
  { x: 440, y: 360 },
  { x: 680, y: 255 },
  { x: 90, y: 190 },
];

const ROLE_ANGLES = [
  [36, 40, 44, 48],
  [196, 200, 204],
  [210, 215, 220],
  [40, 45, 50],
];

const BAND_LANES = {
  diagUp: [130, 420, 710],
  diagDown: [-210, 100, 410],
  vertical: [140, 368, 596],
  horizontal: [100, 227, 354],
};

function makeExit() {
  return { x: 638, y: 58, w: 88, h: 44, cx: 682, cy: 80 };
}

function makeGuardFromDef(role, def, x, y, angle, fov, range, memory, rng, state, stateTimer, label) {
  const base = { x, y };
  let route = buildRoute(role, base, rng, memory);
  return {
    id: role,
    name: def.name,
    epithet: def.epithet,
    color: def.color,
    trim: def.trim,
    dark: def.dark,
    silhouette: def.silhouette,
    x,
    y,
    baseX: x,
    baseY: y,
    angle,
    fov,
    range,
    speed: 30 + rng.float(0, 7),
    waypoints: route,
    wpIndex: 0,
    state: state || route[0].state,
    stateTimer: stateTimer ?? route[0].wait,
    targetAngle: angle,
    suspicion: 0,
    memory,
    label: label || null,
    investigate: null,
    seenPlayer: false,
    coneOn: true,
    cone: [],
    lastSeenAt: -99,
  };
}

function applyRouteSanitize(guard, coverRectsList) {
  guard.waypoints = sanitizeRoute(guard.waypoints, coverRectsList);
  const first = guard.waypoints[0];
  if (!guard.label) {
    guard.x = first.x;
    guard.y = first.y;
  }
}

export function buildCoverLevel(meta) {
  const cover = coverList(COVER_SPECS);
  const rects = coverRects({ cover });
  const guards = COVER_GUARDS.map((g) => {
    const def = STATUE_GUARDS.find((d) => d.name === g.name);
    const guard = makeGuardFromDef(g.role, def, g.x, g.y, g.angle, g.fov, g.range, g.memory || 0, new RNG(levelSeed(COVER_LEVEL_ID) + g.role), g.state, g.stateTimer, g.label);
    guard.waypoints = [{ x: g.x, y: g.y, angle: g.angle, wait: g.stateTimer, state: g.state }];
    guard.suspicion = g.suspicion || 0;
    guard.state = g.state;
    guard.stateTimer = g.stateTimer;
    guard.targetAngle = g.angle;
    guard.coneOn = g.state !== 'dozes';
    return guard;
  });
  const s2 = Math.SQRT1_2;
  const band = makeBand('diagUp', [500 * s2, 1080 * s2, 180 * s2], 0, 6.4);
  return {
    ...meta,
    id: COVER_LEVEL_ID,
    number: COVER_LEVEL_ID + 1,
    galleryIndex: 0,
    cycle: 6,
    galleryName: GALLERIES[0].name,
    wing: GALLERIES[0].wing,
    tone: 0,
    cover,
    guards,
    playerStart: { x: 140, y: 360 },
    steal: { x: 510, y: 190, value: 1140, label: 'Onyx Idol', tag: '$1,140' },
    exit: makeExit(),
    band,
    par: 47,
    coverLevel: true,
    headlineText: 'SLIP IN 2.6 s — or the lamp sweep takes the $1,140 idol',
    countdownPos: { x: 330, y: 420 },
    ghostLabelPos: { x: 500, y: 340 },
    audioCue: { x: 10, y: 424, text: "warden's keys jingle · heard, not seen · 4 tiles right" },
    playerPillPos: { x: 18, y: 396 },
    coverRects: rects,
  };
}

export function generateLevel(index, memoryMap = {}) {
  const id = ((Math.floor(index) % LEVEL_COUNT) + LEVEL_COUNT) % LEVEL_COUNT;
  const { galleryIndex, cycle, gallery } = galleryForLevel(id);
  const meta = {
    id,
    number: id + 1,
    galleryIndex,
    cycle,
    galleryName: gallery.name,
    wing: gallery.wing,
    tone: gallery.tone,
    floor: FLOOR_TONES[gallery.tone],
  };
  if (id === COVER_LEVEL_ID) return buildCoverLevel(meta);

  const rng = new RNG(levelSeed(id) ^ 0x51ed270b);
  const kinds = rng.shuffle(COVER_KINDS);
  let kindCursor = 0;
  const specs = SLOTS.map((slot, i) => {
    let kind = kinds[kindCursor % kinds.length];
    let tries = 0;
    while ((kind.minW > slot.maxW || kind.minH > slot.maxH) && tries < COVER_KINDS.length) {
      kindCursor++;
      kind = kinds[kindCursor % kinds.length];
      tries++;
    }
    kindCursor++;
    const x = rng.int(slot.x[0], slot.x[1]);
    const y = rng.int(slot.y[0], slot.y[1]);
    const w = Math.max(kind.minW, Math.min(slot.maxW, slot.w + rng.int(-4, 4)));
    const h = Math.max(kind.minH, Math.min(slot.maxH, slot.h + rng.int(-3, 3)));
    return { kind: kind.id, x, y, w, h };
  });
  const cover = coverList(specs);
  const rects = coverRects({ cover });

  const guardDefs = rng.shuffle(STATUE_GUARDS).slice(0, 4);
  const guards = guardDefs.map((def, role) => {
    const base = ROLE_BASE[role];
    let x = base.x + rng.int(-8, 8);
    let y = base.y + rng.int(-8, 8);
    if (collidesAny(x, y, GUARD_RADIUS + 4, rects)) {
      x = base.x;
      y = base.y;
    }
    const angle = deg(rng.pick(ROLE_ANGLES[role]));
    const fov = deg(rng.int(48, 56));
    const range = rng.int(100, 120);
    const memory = memoryMap[def.name] || 0;
    const guard = makeGuardFromDef(role, def, x, y, angle, fov, range, memory, rng, null, null, null);
    applyRouteSanitize(guard, rects);
    guard.x = x;
    guard.y = y;
    guard.waypoints[0] = { ...guard.waypoints[0], x, y };
    guard.angle = angle;
    guard.targetAngle = angle;
    guard.state = guard.waypoints[0].state || 'turns';
    guard.stateTimer = guard.waypoints[0].wait;
    guard.coneOn = guard.state !== 'dozes';
    return guard;
  });

  const orientation = ['diagUp', 'diagDown', 'vertical', 'horizontal'][(galleryIndex + cycle) % 4];
  const lanes = BAND_LANES[orientation];
  const startIndex = (galleryIndex + cycle) % 3;
  const band = makeBand(orientation, lanes, startIndex, 6.4);

  const stealX = 510 + rng.int(-8, 8);
  const stealY = 190 + rng.int(-6, 6);
  const relic = RELICS[(galleryIndex * 5 + cycle * 7 + 3) % RELICS.length];
  const value = 960 + ((galleryIndex * 17 + cycle * 23) % 9) * 40;
  const par = 42 + cycle * 2 + (galleryIndex % 5);

  return {
    ...meta,
    cover,
    guards,
    playerStart: { x: 70, y: 390 },
    steal: { x: stealX, y: stealY, value, label: relic, tag: '$' + value.toLocaleString('en-US') },
    exit: makeExit(),
    band,
    par,
    coverLevel: false,
    headlineText: null,
    countdownPos: null,
    ghostLabelPos: null,
    audioCue: null,
    playerPillPos: null,
    coverRects: rects,
  };
}

export function levelCounts() {
  return {
    galleries: GALLERY_COUNT,
    cycles: CYCLES_PER_GALLERY,
    levels: LEVEL_COUNT,
    medals: LEVEL_COUNT * 3,
    coverKinds: COVER_KINDS.length,
    guards: STATUE_GUARDS.length,
  };
}

export function levelLabel(index) {
  const l = generateLevel(index);
  return `${String(l.number).padStart(3, '0')} · ${l.galleryName}`;
}
