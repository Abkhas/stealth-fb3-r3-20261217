// Player movement: walk, dash and the footfall ramp that feeds noise.
import { FIELD, PLAYER_RADIUS, PLAYER_SPEED, DASH_SPEED } from '../config.js';
import { moveCircle } from '../world/collision.js';
import { clamp } from '../engine/math.js';

export function updatePlayer(world, dt, controls) {
  const p = world.player;
  if (world.finished || world.waiting) {
    p.moving = false;
    p.dashing = false;
    p.speed = 0;
    world.footfall = Math.max(0, world.footfall - dt * 1.8);
    return;
  }
  const dx = controls.dx || 0;
  const dy = controls.dy || 0;
  const moving = dx !== 0 || dy !== 0;
  const dashing = moving && !!controls.dash;
  const speed = dashing ? DASH_SPEED : PLAYER_SPEED;
  if (moving) {
    const bx = p.x;
    const by = p.y;
    moveCircle(p, dx * speed * dt, dy * speed * dt, PLAYER_RADIUS, world.coverRects);
    p.x = clamp(p.x, PLAYER_RADIUS + 8, FIELD.w - PLAYER_RADIUS - 8);
    p.y = clamp(p.y, PLAYER_RADIUS + 8, FIELD.h - PLAYER_RADIUS - 8);
    p.speed = Math.hypot(p.x - bx, p.y - by) / Math.max(dt, 1e-6);
    p.angle = Math.atan2(dy, dx);
  } else {
    p.speed = 0;
  }
  p.moving = moving;
  p.dashing = dashing;
  const target = dashing ? 1.0 : moving ? 0.26 : 0;
  const k = 1 - Math.exp(-(dashing ? 7 : 4) * dt);
  world.footfall = clamp(world.footfall + (target - world.footfall) * k, 0, 1);
  world.dashFx = Math.max(0, (world.dashFx || 0) - dt);
  if (dashing) world.dashFx = 0.18;
  if (moving) {
    world.stepTimer = (world.stepTimer || 0) - dt;
    if (world.stepTimer <= 0) {
      world.stepTimer = dashing ? 0.15 : 0.33;
      world.onStep?.(dashing);
    }
  } else {
    world.stepTimer = 0;
  }
}
