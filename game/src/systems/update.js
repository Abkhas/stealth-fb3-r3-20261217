// One simulation tick: timers, clock, player, guards, detection, noise, exit.
import { updatePlayer } from '../actors/player.js';
import { updateGuard } from '../actors/guard.js';
import { updateTricks } from './tricks.js';
import { updateDetection } from './detection.js';
import { updateNoise } from './noise.js';
import { checkExit } from './objectives.js';
import { refreshDerived } from '../world/world.js';

export function stepWorld(world, dt, controls = {}) {
  dt = Math.min(Math.max(dt, 0), 0.05);
  if (world.finished) {
    world.finishT = (world.finishT || 0) + dt;
    updateTricks(world, dt);
    refreshDerived(world);
    return;
  }
  updateTricks(world, dt);
  if (world.bellFreeze <= 0) world.moonClock += dt;
  world.runTime += dt;
  updatePlayer(world, dt, controls);
  for (const g of world.guards) updateGuard(world, g, dt);
  refreshDerived(world);
  updateDetection(world, dt);
  updateNoise(world, dt);
  refreshDerived(world);
  checkExit(world);
}
