// Statue guard routes. Memory adds a detour and a little speed on later attempts.
import { collidesAny } from '../world/collision.js';
import { GUARD_RADIUS } from '../config.js';

export function makeWaypoint(x, y, angle, wait = 1.6, state = 'turns') {
  return { x, y, angle, wait, state };
}

export function buildRoute(role, base, rng, memory = 0) {
  const routes = [
    [
      [base.x, base.y, 40, 1.8, 'turns'],
      [base.x + 26, base.y + 48, 64, 1.5, 'looks away'],
      [base.x - 8, base.y + 18, 18, 1.2, 'dozes'],
    ],
    [
      [base.x, base.y, 200, 1.9, 'turns'],
      [base.x + 26, base.y - 34, 228, 1.4, 'looks away'],
      [base.x + 8, base.y - 8, 172, 1.2, 'dozes'],
    ],
    [
      [base.x, base.y, 215, 2.0, 'turns'],
      [base.x - 30, base.y - 38, 248, 1.5, 'looks away'],
      [base.x - 12, base.y - 10, 190, 1.2, 'dozes'],
    ],
    [
      [base.x, base.y, 45, 1.8, 'turns'],
      [base.x + 32, base.y - 22, 12, 1.4, 'looks away'],
      [base.x + 10, base.y - 6, 78, 1.2, 'dozes'],
    ],
  ];
  const template = routes[role % routes.length];
  const out = [];
  for (const [x, y, degAngle, wait, state] of template) {
    const jx = x + rng.float(-6, 6);
    const jy = y + rng.float(-6, 6);
    out.push(makeWaypoint(jx, jy, (degAngle * Math.PI) / 180, wait + rng.float(-0.2, 0.2), state));
  }
  if (memory > 0) {
    // A learned detour: the guard adds a sweep toward the middle of the room.
    const last = out[out.length - 1];
    const detour = makeWaypoint(
      Math.max(40, Math.min(696, base.x + (role < 2 ? 38 : -38))),
      Math.max(40, Math.min(414, base.y + (role % 2 === 0 ? 26 : -26))),
      last.angle + 0.35,
      1.1,
      'turns',
    );
    out.splice(out.length - 1, 0, detour);
  }
  return out;
}

export function sanitizeRoute(route, coverRects) {
  const safe = [];
  for (const wp of route) {
    if (!collidesAny(wp.x, wp.y, GUARD_RADIUS, coverRects)) safe.push(wp);
  }
  if (safe.length === 0) return route.slice(0, 1);
  return safe;
}
