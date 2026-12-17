// Vision and the WARY meter: solid cones, moonpatch safety, near misses and alarms.
import { buildCone, pointInCone, smokeBlocks } from '../world/raycast.js';
import { segmentBlocked } from '../engine/geometry.js';
import { clamp, dist } from '../engine/math.js';

export const COOL_RATE = 0.0967;
export const ALARM_COST = 120;
export const NEAR_MISS_THRESHOLD = 0.22;

const STATE_RATE = {
  turns: 0.55,
  'looks away': 0.42,
  'losing interest': 0.40,
  patrol: 0.62,
  investigates: 0.45,
  wary: 0.80,
  dozes: 0,
};

function triggerNearMiss(world, guard) {
  world.nearMiss = { active: true, t: 0, guard: guard.name, alarm: false };
  world.nearMissT = 0;
  world.nearMissCount = (world.nearMissCount || 0) + 1;
  world.peakSeen = Math.max(world.peakSeen, world.wary);
  guard.memory = (guard.memory || 0) + 1;
  world.memory[guard.name] = guard.memory;
  world.onMemory?.(guard.name, guard.memory);
  world.onNearMiss?.(guard);
}

export function triggerAlarm(world, guard) {
  world.alarmCount = (world.alarmCount || 0) + 1;
  world.alarmFlash = 1.0;
  world.exitSealed = 4.0;
  world.toll += ALARM_COST;
  world.wary = 0.55;
  world.peakSeen = Math.max(world.peakSeen, 1);
  world.nearMiss = { active: true, t: 0, guard: guard ? guard.name : null, alarm: true };
  world.nearMissT = 0;
  if (guard) {
    guard.memory = (guard.memory || 0) + 1;
    world.memory[guard.name] = guard.memory;
    world.onMemory?.(guard.name, guard.memory);
  }
  // Caught: the player is escorted back to the gallery door.
  const p = world.player;
  p.x = world.level.playerStart.x;
  p.y = world.level.playerStart.y;
  p.moving = false;
  p.dashing = false;
  p.speed = 0;
  world.footfall = 0;
  world.waiting = null;
  for (const g of world.guards) {
    g.x = g.baseX;
    g.y = g.baseY;
    g.wpIndex = 0;
    g.suspicion = 0.35;
    g.state = 'losing interest';
    g.stateTimer = 0;
    g.investigate = null;
    g.coneOn = true;
    const wp = g.waypoints[0];
    if (wp) {
      g.angle = wp.angle;
      g.targetAngle = wp.angle;
    }
  }
  world.onAlarm?.(guard);
}

export function updateDetection(world, dt) {
  for (const g of world.guards) buildCone(g, world.coverRects);
  if (world.finished) {
    world.seenBy = null;
    return;
  }
  const p = world.player;
  let anySeen = false;
  let strongest = null;

  for (const g of world.guards) {
    let visible = false;
    if (g.state !== 'dozes' && g.coneOn !== false && g.cone.length >= 3) {
      if (!p.inMoonpatch && pointInCone(g, p.x, p.y)) {
        if (!smokeBlocks(g.x, g.y, p.x, p.y, world.smoke)) {
          visible = !segmentBlocked(g.x, g.y, p.x, p.y, world.coverRects);
        }
      }
    }
    g.seenPlayer = visible;

    if (visible) {
      anySeen = true;
      const d = dist(g.x, g.y, p.x, p.y);
      const closeness = 1 - clamp(d / g.range, 0, 1);
      const base = STATE_RATE[g.state] ?? 0.6;
      const rate = base * (0.6 + 0.6 * closeness) * (p.dashing ? 1.5 : 1);
      g.suspicion = clamp(g.suspicion + rate * dt, 0, 1);
      g.lastSeenAt = world.runTime;
      if (g.state !== 'wary') {
        g.state = 'wary';
        g.stateTimer = 0;
        g.investigate = null;
        g.coneOn = true;
      }
      if (!strongest || g.suspicion > strongest.suspicion) strongest = g;
    } else {
      g.suspicion = Math.max(0, g.suspicion - COOL_RATE * dt);
      if (g.state === 'wary') {
        g.state = 'losing interest';
        g.stateTimer = 0;
        if (world.wary > NEAR_MISS_THRESHOLD) triggerNearMiss(world, g);
      }
    }
  }

  if (anySeen) {
    const rate = 0.40 * (p.dashing ? 1.5 : 1);
    world.wary = clamp(world.wary + rate * dt, 0, 1);
    world.seenBy = strongest ? strongest.name : null;
  } else {
    world.wary = Math.max(0, world.wary - COOL_RATE * dt);
    world.seenBy = null;
  }
  world.peakSeen = Math.max(world.peakSeen, world.wary);

  if (world.wary >= 0.999 || (strongest && strongest.suspicion >= 0.999)) {
    triggerAlarm(world, strongest);
  }
}
