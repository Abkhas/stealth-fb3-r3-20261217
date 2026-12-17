// Statue guard state machine: pause/turn, patrol, investigate, lose interest, wary.
import { GUARD_RADIUS } from '../config.js';
import { moveCircle } from '../world/collision.js';
import { approachAngle, dist, atan2 } from '../engine/math.js';

export function updateGuard(world, guard, dt) {
  const player = world.player;
  const freeze = world.bellFreeze > 0;
  const speedMul = (1 + 0.08 * (guard.memory || 0)) * (freeze ? 0.55 : 1);

  if (guard.state === 'wary') {
    // Locked on while the player is visible; detection handles the transition out.
    const target = atan2(player.y - guard.y, player.x - guard.x);
    guard.angle = approachAngle(guard.angle, target, 3.4 * dt);
    guard.coneOn = true;
    return;
  }

  if (guard.state === 'losing interest') {
    if (guard.suspicion <= 0.04) {
      guard.state = 'patrol';
      guard.wpIndex = (guard.wpIndex + 1) % guard.waypoints.length;
      guard.stateTimer = 0;
      guard.coneOn = true;
    }
    return;
  }

  if (guard.state === 'investigates') {
    guard.stateTimer -= dt;
    if (guard.investigate) {
      const target = atan2(guard.investigate.y - guard.y, guard.investigate.x - guard.x);
      guard.angle = approachAngle(guard.angle, target, 2.9 * dt);
    }
    guard.coneOn = true;
    if (guard.stateTimer <= 0) {
      guard.investigate = null;
      guard.state = 'patrol';
      guard.wpIndex = (guard.wpIndex + 1) % guard.waypoints.length;
      guard.stateTimer = 0;
    }
    return;
  }

  if (guard.state === 'patrol') {
    const wp = guard.waypoints[guard.wpIndex];
    if (!wp) {
      guard.state = 'turns';
      guard.stateTimer = 1;
      return;
    }
    const dx = wp.x - guard.x;
    const dy = wp.y - guard.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      guard.x = wp.x;
      guard.y = wp.y;
      guard.state = wp.state || 'turns';
      guard.stateTimer = wp.wait;
      guard.targetAngle = wp.angle;
      guard.coneOn = guard.state !== 'dozes';
      return;
    }
    const step = Math.min(d, guard.speed * speedMul * dt);
    moveCircle(guard, (dx / d) * step, (dy / d) * step, GUARD_RADIUS, world.coverRects);
    guard.angle = approachAngle(guard.angle, atan2(dy, dx), 2.6 * dt);
    guard.coneOn = true;
    return;
  }

  // Paused states: turns, looks away, dozes.
  guard.stateTimer -= dt;
  guard.coneOn = guard.state !== 'dozes';
  guard.angle = approachAngle(guard.angle, guard.targetAngle, 2.2 * dt);
  if (guard.stateTimer <= 0) {
    guard.state = 'patrol';
    guard.wpIndex = (guard.wpIndex + 1) % guard.waypoints.length;
    guard.stateTimer = 0;
    guard.coneOn = true;
  }
}

export function guardDistance(guard, x, y) {
  return dist(guard.x, guard.y, x, y);
}
