// Priced tricks: wait, marble, smoke, fire bell. Every use adds to the toll.
import { FIELD } from '../config.js';
import { clamp } from '../engine/math.js';
import { bandState } from '../world/moonpatch.js';
import { emitNoise } from './noise.js';
import { nearestGuard } from './forecast.js';

export const PRICES = { wait: 44, marble: 25, smoke: 150, pick: 75, alarm: 120 };

function clampTarget(x, y, pad = 10) {
  return { x: clamp(x, pad, FIELD.w - pad), y: clamp(y, pad, FIELD.h - pad) };
}

export function useMarble(world, tx, ty) {
  if (world.finished || world.waiting) return false;
  if (world.marbles <= 0) {
    world.onDenied?.('no marbles left');
    return false;
  }
  const dx = tx ?? world.player.x + Math.cos(world.player.angle) * 90;
  const dy = ty ?? world.player.y + Math.sin(world.player.angle) * 90;
  const target = clampTarget(dx, dy);
  world.marbles--;
  world.toll += PRICES.marble;
  emitNoise(world, target.x, target.y, 260, 0.04, { lure: true, lureStrength: 0.04 });
  if (!world.marbleFx) world.marbleFx = [];
  world.marbleFx.push({ x: target.x, y: target.y, t: 0.8, max: 0.8 });
  world.onTool?.('marble');
  return true;
}

export function useSmoke(world, tx, ty) {
  if (world.finished || world.waiting) return false;
  if (world.smokeCount <= 0) {
    world.onDenied?.('no smoke left');
    return false;
  }
  const target = clampTarget(tx ?? world.player.x, ty ?? world.player.y);
  world.smokeCount--;
  world.toll += PRICES.smoke;
  world.smoke.push({ x: target.x, y: target.y, radius: 62, t: 5.0, max: 5.0 });
  world.onTool?.('smoke');
  return true;
}

export function useBell(world) {
  if (world.finished || world.waiting) return false;
  if (world.bellCooldown > 0) {
    world.onDenied?.(`bell cools ${world.bellCooldown.toFixed(1)} s`);
    return false;
  }
  world.bellFreeze = 6.0;
  world.bellCooldown = 8.0;
  world.bellFlash = 1.0;
  world.wary = clamp(world.wary + 0.20, 0, 0.98);
  emitNoise(world, world.player.x, world.player.y, 420, 0.18, { lure: true, lureStrength: 0.18 });
  world.onTool?.('bell');
  return true;
}

export function startWait(world) {
  if (world.finished || world.waiting) return false;
  const st = bandState(world.level.band, world.moonClock);
  const dur = st.timeToChange + 0.06;
  world.toll += PRICES.wait;
  world.waiting = { t: dur, total: dur };
  world.onWait?.();
  return true;
}

export function updateTricks(world, dt) {
  world.smoke = world.smoke.filter((s) => {
    s.t -= dt;
    return s.t > 0;
  });
  if (world.marbleFx) {
    world.marbleFx = world.marbleFx.filter((m) => {
      m.t -= dt;
      return m.t > 0;
    });
  }
  if (world.noiseFx) {
    world.noiseFx = world.noiseFx.filter((n) => {
      n.t -= dt;
      return n.t > 0;
    });
  }
  world.exitSealed = Math.max(0, world.exitSealed - dt);
  world.bellFreeze = Math.max(0, world.bellFreeze - dt);
  world.bellCooldown = Math.max(0, world.bellCooldown - dt);
  world.bellFlash = Math.max(0, world.bellFlash - dt * 1.6);
  world.alarmFlash = Math.max(0, (world.alarmFlash || 0) - dt * 1.1);
  world.stealFlash = Math.max(0, (world.stealFlash || 0) - dt * 2.0);
  world.objectiveFlash = Math.max(0, (world.objectiveFlash || 0) - dt * 2.0);
  world.dashFx = Math.max(0, (world.dashFx || 0) - dt);

  if (world.waiting) {
    world.waiting.t -= dt;
    if (world.waiting.t <= 0) {
      world.waiting = null;
      for (const g of world.guards) {
        if (g.state === 'wary') continue;
        g.suspicion = 0;
        if (g.state === 'losing interest') {
          g.state = 'patrol';
          g.wpIndex = (g.wpIndex + 1) % g.waypoints.length;
          g.stateTimer = 0;
        }
      }
      world.waitResetGuard = nearestGuard(world).name;
      world.onWaitDone?.(world.waitResetGuard);
    }
  }

  if (world.nearMiss && world.nearMiss.active && !world.keepNearMiss) {
    world.nearMissT = (world.nearMissT || 0) + dt;
    if (world.nearMissT > 5.5) world.nearMiss.active = false;
  }
  if (world.message) {
    world.message.t -= dt;
    if (world.message.t <= 0) world.message = null;
  }
}
