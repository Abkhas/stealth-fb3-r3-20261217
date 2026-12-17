// Mutable run state and derived visibility/band fields shared by simulation and HUD.
import { inMoonpatch, bandState, humState } from './moonpatch.js';
import { nearestCover } from './collision.js';

export function refreshDerived(world) {
  const st = bandState(world.level.band, world.moonClock);
  world.bandState = st;
  world.timeToChange = st.timeToChange;
  const p = world.player;
  p.inMoonpatch = inMoonpatch(world.level.band, world.moonClock, p.x, p.y, 2);
  const cover = nearestCover(world.level, p.x, p.y, 40);
  p.cover = cover ? cover.label : null;
  world.hum = humState(world.moonClock);
  if (world.seenBy) p.pill = `SEEN by ${world.seenBy}`;
  else if (p.inMoonpatch) p.pill = 'in moonpatch = hidden';
  else if (p.cover) p.pill = `behind ${p.cover.toLowerCase()} = hidden`;
  else p.pill = 'exposed';
  return world;
}

export function createWorld(level, opts = {}) {
  const guards = level.guards.map((g) => ({
    ...g,
    waypoints: g.waypoints.map((w) => ({ ...w })),
    cone: g.cone ? g.cone.map((p) => ({ ...p })) : [],
  }));
  const world = {
    level,
    player: {
      x: level.playerStart.x,
      y: level.playerStart.y,
      angle: 0,
      radius: 11,
      speed: 0,
      moving: false,
      dashing: false,
      inMoonpatch: false,
      cover: null,
      pill: 'exposed',
    },
    guards,
    coverRects: level.coverRects.map((r) => ({ ...r })),
    moonClock: opts.moonClock ?? 0,
    runTime: opts.runTime ?? 0,
    wary: opts.wary ?? 0,
    peakSeen: opts.peakSeen ?? 0,
    toll: opts.toll ?? 0,
    stolen: false,
    finished: false,
    finishT: 0,
    alarmCount: 0,
    nearMissCount: opts.nearMissCount ?? 0,
    exitSealed: 0,
    nearMiss: opts.nearMiss ?? null,
    nearMissT: 0,
    keepNearMiss: opts.keepNearMiss ?? false,
    footfall: opts.footfall ?? 0,
    noisePulseT: 0,
    stepTimer: 0,
    dashFx: 0,
    smoke: [],
    marbles: 2,
    smokeCount: 1,
    pick: 1,
    activeTool: 'marble',
    bellFreeze: 0,
    bellCooldown: 0,
    bellFlash: 0,
    waiting: null,
    hum: humState(0),
    bandState: null,
    timeToChange: 0,
    seenBy: null,
    memory: { ...(opts.memory || {}) },
    grade: null,
    message: null,
    marbleFx: [],
    noiseFx: [],
    alarmFlash: 0,
    stealFlash: 0,
    objectiveFlash: 0,
    waitResetGuard: null,
    silentSteal: false,
    ...(opts.world || {}),
  };
  refreshDerived(world);
  return world;
}
