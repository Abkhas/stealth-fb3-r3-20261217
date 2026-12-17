// Steal the idol, then reach the moon door. Both are close-range actions.
import { dist } from '../engine/math.js';
import { emitNoise } from './noise.js';
import { finishLevel } from './scoring.js';
import { PRICES } from './tricks.js';

export const STEAL_RANGE = 52;

export function trySteal(world) {
  if (world.finished || world.stolen) return false;
  const s = world.level.steal;
  if (dist(world.player.x, world.player.y, s.x, s.y) > STEAL_RANGE) {
    world.onDenied?.('move closer to the idol');
    return false;
  }
  if (world.pick > 0) {
    world.pick--;
    world.toll += PRICES.pick;
    world.silentSteal = true;
  } else {
    world.silentSteal = false;
    emitNoise(world, s.x, s.y, 120, 0.12, { lure: false });
  }
  world.stolen = true;
  world.stealFlash = 1.0;
  world.objectiveFlash = 1.0;
  world.onSteal?.(world.silentSteal);
  return true;
}

export function checkExit(world) {
  if (world.finished) return false;
  const p = world.player;
  const ex = world.level.exit;
  const near = p.x > ex.x - 14 && p.x < ex.x + ex.w + 14 && p.y > ex.y - 14 && p.y < ex.y + ex.h + 14;
  if (!near) return false;
  if (!world.stolen) {
    if (!world.message) world.onDenied?.('steal the idol first');
    return false;
  }
  if (world.exitSealed > 0) {
    if (!world.message) world.onDenied?.(`exit sealed ${world.exitSealed.toFixed(1)} s`);
    return false;
  }
  finishLevel(world);
  return true;
}
